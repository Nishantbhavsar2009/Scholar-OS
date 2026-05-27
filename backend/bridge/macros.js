/**
 * Macro Runner for Scholar OS Bridge
 *
 * Executes macro templates step-by-step, supporting:
 * - create_task: Creates a task in local SQLite
 * - create_calendar_event: Creates an Apple Calendar event (via osascript)
 * - run_applescript: Runs arbitrary AppleScript (preview mode only by default)
 * - openclaw.runSkill: Runs an OpenClaw skill
 * - start_pomodoro: Starts a Pomodoro timer session
 *
 * SAFETY:
 * - All OS-modifying steps run in PREVIEW mode by default
 * - User must confirm before execution
 * - Execution log stored in SQLite for audit trail
 * - Undo hints stored per-run for rollback
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuidv4 } from 'uuid';
import { getDB } from './db.js';
import { runAppleScript, runOpenClawSkill } from './openclaw.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load macro templates from memory/
function loadMacroTemplates() {
    try {
        const templatesPath = path.join(__dirname, '../../memory/macro_templates.json');
        const raw = fs.readFileSync(templatesPath, 'utf-8');
        return JSON.parse(raw);
    } catch (err) {
        console.warn('[Macros] Could not load macro templates:', err.message);
        return [];
    }
}

/**
 * Step Runners — each handles a specific step type
 */
const stepRunners = {
    create_task: (stepData, { preview }) => {
        const { title, priority = 'medium', dueDate, subject = 'General', tags = [] } = stepData;

        if (preview) {
            return {
                status: 'preview',
                action: 'create_task',
                preview: { title, priority, dueDate, subject, tags },
                undoHint: { type: 'delete_task', title },
            };
        }

        const db = getDB();
        const id = uuidv4();
        const now = new Date().toISOString();
        db.prepare(`
      INSERT INTO tasks (id, title, priority, status, due_date, subject, tags, created_at)
      VALUES (?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(id, title, priority, dueDate || null, subject, JSON.stringify(tags), now);

        return {
            status: 'executed',
            action: 'create_task',
            taskId: id,
            undoHint: { type: 'delete_task', taskId: id },
        };
    },

    create_calendar_event: (stepData, { preview }) => {
        const { title, startDate, endDate, calendar = 'Calendar' } = stepData;
        const script = `tell application "Calendar"
  tell calendar "${calendar}"
    make new event with properties {summary:"${title}", start date:date "${startDate}", end date:date "${endDate}"}
  end tell
end tell`;

        return runAppleScript(script, { preview });
    },

    run_applescript: (stepData, { preview }) => {
        const { script } = stepData;
        return runAppleScript(script, { preview });
    },

    'openclaw.runSkill': (stepData, { preview }) => {
        const { skillName, params = {} } = stepData;
        return runOpenClawSkill(skillName, params, { preview });
    },

    start_pomodoro: (stepData, { preview }) => {
        const { duration = 25, subject = 'Study' } = stepData;

        if (preview) {
            return {
                status: 'preview',
                action: 'start_pomodoro',
                preview: { duration, subject },
                undoHint: null, // Can't undo time
            };
        }

        return {
            status: 'executed',
            action: 'start_pomodoro',
            duration,
            subject,
            message: 'Pomodoro session started (bridge-side — frontend integration TODO)',
        };
    },

    find_overdue_tasks: (stepData, { preview }) => {
        const db = getDB();
        const now = new Date().toISOString();
        const tasks = db.prepare(`
          SELECT * FROM tasks
          WHERE status = 'active' AND due_date IS NOT NULL AND due_date < ?
          ORDER BY ${stepData.order === 'priority_desc' ? "CASE priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END" : 'due_date'} ASC
        `).all(now);

        tasks.forEach(t => { t.tags = JSON.parse(t.tags || '[]'); });

        return {
            status: preview ? 'preview' : 'executed',
            action: 'find_overdue_tasks',
            overdue: tasks,
            count: tasks.length,
            undoHint: null,
        };
    },

    suggest_reschedule: async (stepData, { preview }) => {
        const { windows = [], preferred = 'evening', autoRescheduleOptions = {} } = stepData;
        const now = new Date();

        // Build concrete reschedule suggestions
        const suggestions = [];
        if (windows.includes('tomorrow_evening')) {
            const tmrw = new Date(now);
            tmrw.setDate(tmrw.getDate() + 1);
            tmrw.setHours(18, 0, 0, 0);
            suggestions.push({
                window: 'tomorrow_evening',
                startISO: tmrw.toISOString(),
                endISO: new Date(tmrw.getTime() + 90 * 60 * 1000).toISOString(),
                label: `Tomorrow ${tmrw.toLocaleDateString('en-US', { weekday: 'short' })} 6:00 PM`,
            });
        }
        if (windows.includes('weekend_block')) {
            const daysUntilSat = (6 - now.getDay() + 7) % 7 || 7;
            const sat = new Date(now);
            sat.setDate(sat.getDate() + daysUntilSat);
            sat.setHours(10, 0, 0, 0);
            suggestions.push({
                window: 'weekend_block',
                startISO: sat.toISOString(),
                endISO: new Date(sat.getTime() + 120 * 60 * 1000).toISOString(),
                label: `Saturday 10:00 AM (2h block)`,
            });
        }

        if (preview) {
            return {
                status: 'preview',
                action: 'suggest_reschedule',
                preferred,
                suggestions,
                undoHint: null,
            };
        }

        // On execute: actually reschedule the overdue tasks in DB and sync to Apple Reminders
        const db = getDB();
        const pick = suggestions.find(s => s.window.includes(preferred)) || suggestions[0];
        
        // Find overdue tasks (default all overdue priorities, or could be filtered)
        const overdueTasks = db.prepare(`
          SELECT * FROM tasks
          WHERE status = 'active' AND due_date IS NOT NULL AND due_date < ?
        `).all(now.toISOString());

        const testMode = process.env.OPENCLAW_TEST_MODE !== 'false';
        const undoTasksRevert = [];

        if (pick && overdueTasks.length > 0) {
            const newDateStr = pick.startISO;
            const dateObj = new Date(newDateStr);

            for (const task of overdueTasks) {
                // Store original date for undo
                undoTasksRevert.push({ taskId: task.id, originalDueDate: task.due_date });
                // Update in DB
                db.prepare(`UPDATE tasks SET due_date = ? WHERE id = ?`).run(newDateStr, task.id);

                if (!testMode) {
                    try {
                        const { execSync } = await import('child_process');
                        const script = `
tell application "Reminders"
  set myList to list "Reminders"
  set newDate to current date
  set year of newDate to ${dateObj.getFullYear()}
  set month of newDate to ${dateObj.getMonth() + 1}
  set day of newDate to ${dateObj.getDate()}
  set hours of newDate to ${dateObj.getHours()}
  set minutes of newDate to ${dateObj.getMinutes()}
  make new reminder at myList with properties {name:"${task.title}", due date:newDate}
end tell`;
                        execSync(`osascript << 'APPLESCRIPT'
${script}
APPLESCRIPT`);
                    } catch (err) {
                        console.warn(`[Macros] Apple Reminders sync failed for task ${task.title}:`, err.message);
                    }
                }
            }
        }

        return {
            status: 'executed',
            action: 'suggest_reschedule',
            preferred,
            suggestions,
            rescheduledCount: overdueTasks.length,
            appleRemindersSync: !testMode,
            undoHint: { type: 'revert_task_dates', tasks: undoTasksRevert },
        };
    },

    cleanup_tasks: (stepData, { preview }) => {
        const { keepDays = 7 } = stepData;
        if (preview) {
            return { status: 'preview', action: 'cleanup_tasks', keepDays, undoHint: null };
        }
        
        const db = getDB();
        const cutoff = new Date(Date.now() - keepDays * 24 * 60 * 60 * 1000).toISOString();
        const res = db.prepare(`DELETE FROM tasks WHERE status = 'completed' AND updated_at < ?`).run(cutoff);
        
        return {
            status: 'executed',
            action: 'cleanup_tasks',
            deletedCount: res.changes,
            undoHint: null, // Cannot undo deletion easily without soft deletes
        };
    },

    reset_habits: (stepData, { preview }) => {
        if (preview) {
            return { status: 'preview', action: 'reset_habits', undoHint: null };
        }
        // Habit reset is done by the frontend Dexie DB when it sees this action in the results
        return {
            status: 'executed',
            action: 'reset_habits',
            message: 'Frontend will clear local habit entries',
            undoHint: null,
        };
    },
};

/**
 * Run a macro by ID.
 * @param {string} macroId
 * @param {object} params - User-provided parameter overrides
 * @param {object} opts
 * @param {boolean} opts.preview - If true, preview all steps without executing
 */
export async function runMacro(macroId, params = {}, { preview = true } = {}) {
    const templates = loadMacroTemplates();
    const macro = templates.find((m) => m.id === macroId);

    if (!macro) {
        throw new Error(`Macro not found: ${macroId}`);
    }

    const db = getDB();
    const runId = uuidv4();
    const now = new Date().toISOString();

    // Resolve params (user overrides → template defaults)
    const resolvedParams = {};
    for (const [key, paramDef] of Object.entries(macro.params || {})) {
        resolvedParams[key] = params[key] ?? paramDef.default;
    }

    // Insert macro_runs row FIRST (so execution_log FK resolves)
    db.prepare(`
    INSERT INTO macro_runs (id, macro_id, params, status, preview_result, undo_hints, created_at)
    VALUES (?, ?, ?, 'running', '[]', '[]', ?)
  `).run(runId, macroId, JSON.stringify(resolvedParams), now);

    // Execute steps
    const stepResults = [];
    const undoHints = [];

    for (const step of macro.steps) {
        const runner = stepRunners[step.type];
        if (!runner) {
            stepResults.push({
                step: step.type,
                status: 'skipped',
                reason: `Unknown step type: ${step.type}`,
            });
            continue;
        }

        // Resolve step data with params
        const resolvedData = resolveStepData(step.data || {}, resolvedParams);
        const result = await runner(resolvedData, { preview });

        stepResults.push({ step: step.type, ...result });

        // Log to execution_log
        db.prepare(`
      INSERT INTO execution_log (run_id, step_type, step_data, status, result, timestamp)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(runId, step.type, JSON.stringify(resolvedData), result.status, JSON.stringify(result), now);

        if (result.undoHint) {
            undoHints.push(result.undoHint);
        }
    }

    // Update macro_runs with final results
    db.prepare(`
    UPDATE macro_runs SET status = ?, preview_result = ?, undo_hints = ? WHERE id = ?
  `).run(
        preview ? 'previewed' : 'executed',
        JSON.stringify(stepResults),
        JSON.stringify(undoHints),
        runId
    );

    // Append to log file
    appendToLogFile(runId, macroId, preview, stepResults);

    return {
        runId,
        macroId,
        macroName: macro.name,
        mode: preview ? 'preview' : 'executed',
        steps: stepResults,
        undoAvailable: undoHints.length > 0,
        timestamp: now,
    };
}

/**
 * Undo a previous macro run using stored undo hints.
 */
export async function undoMacroRun(runId) {
    const db = getDB();
    const run = db.prepare('SELECT * FROM macro_runs WHERE id = ?').get(runId);

    if (!run) {
        throw new Error(`Macro run not found: ${runId}`);
    }

    if (run.status === 'undone') {
        return { status: 'already_undone', runId };
    }

    const undoHints = JSON.parse(run.undo_hints || '[]');

    if (undoHints.length === 0) {
        return {
            status: 'no_undo',
            runId,
            message: 'No undo hints available. Manual rollback may be required.',
            manualSteps: [
                'Check Apple Reminders for any items created by this macro',
                'Check Apple Calendar for any events created by this macro',
                'Check the tasks table in the SQLite database',
            ],
        };
    }

    const undoResults = [];
    for (const hint of undoHints) {
        switch (hint.type) {
            case 'delete_task': {
                if (hint.taskId) {
                    db.prepare('DELETE FROM tasks WHERE id = ?').run(hint.taskId);
                    undoResults.push({ type: 'delete_task', taskId: hint.taskId, status: 'done' });
                } else {
                    undoResults.push({ type: 'delete_task', status: 'skipped', reason: 'No taskId' });
                }
                break;
            }
            case 'revert_task_dates': {
                if (hint.tasks && hint.tasks.length > 0) {
                    for (const t of hint.tasks) {
                        db.prepare('UPDATE tasks SET due_date = ? WHERE id = ?').run(t.originalDueDate, t.taskId);
                    }
                    undoResults.push({ type: 'revert_task_dates', updatedCount: hint.tasks.length, status: 'done' });
                }
                break;
            }
            default:
                undoResults.push({
                    type: hint.type,
                    status: 'unsupported',
                    message: `Cannot auto-undo "${hint.type}". Manual rollback required.`,
                });
        }
    }

    db.prepare('UPDATE macro_runs SET status = ?, undone_at = ? WHERE id = ?')
        .run('undone', new Date().toISOString(), runId);

    return { status: 'undone', runId, results: undoResults };
}

/**
 * Resolve template variables in step data.
 * Replaces {{paramName}} with resolved values.
 */
function resolveStepData(data, params) {
    const resolved = {};
    for (const [key, value] of Object.entries(data)) {
        if (typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}')) {
            const paramKey = value.slice(2, -2).trim();
            resolved[key] = params[paramKey] ?? value;
        } else {
            resolved[key] = value;
        }
    }
    return resolved;
}

/**
 * Append macro run to the log file for audit trail.
 */
function appendToLogFile(runId, macroId, preview, results) {
    const logDir = path.join(__dirname, 'logs');
    const logPath = path.join(logDir, 'macro_runs.log');

    try {
        if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

        const entry = `[${new Date().toISOString()}] runId=${runId} macroId=${macroId} mode=${preview ? 'preview' : 'execute'} steps=${results.length}\n`;
        fs.appendFileSync(logPath, entry);
    } catch (err) {
        console.warn('[Macros] Failed to append log:', err.message);
    }
}
