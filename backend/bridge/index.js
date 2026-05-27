/**
 * Scholar OS — Local Mac Bridge
 * Express server that bridges the PWA with macOS capabilities (OpenClaw, AppleScript).
 *
 * Endpoints:
 *   GET  /health                  — Bridge status + OpenClaw availability
 *   POST /api/v1/task             — Create a task in local SQLite
 *   POST /api/v1/create-reminder  — Create an Apple Reminder (preview mode)
 *   POST /api/v1/run-macro        — Execute a macro (preview → confirm flow)
 *   POST /api/v1/macro/:id/undo   — Undo a macro run using stored hints
 *
 * SECURITY: This server runs LOCALLY on the user's Mac. Never expose to public
 * internet without authentication. See docs/SECURITY.md.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import { v4 as uuidv4 } from 'uuid';
import { initDB, getDB } from './db.js';
import { checkOpenClawAvailable } from './openclaw.js';
import { runMacro, undoMacroRun } from './macros.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// ─── Health Check ────────────────────────────────────────────────────────────

app.get('/health', async (req, res) => {
    const openclawAvailable = await checkOpenClawAvailable();
    res.json({
        status: 'ok',
        version: '0.1.0',
        openclaw_available: openclawAvailable,
        timestamp: new Date().toISOString(),
        test_mode: process.env.OPENCLAW_TEST_MODE === 'true',
    });
});

// ─── Tasks ───────────────────────────────────────────────────────────────────

app.post('/api/v1/task', (req, res) => {
    try {
        const { title, priority = 'medium', dueDate = null, subject = 'General', tags = [] } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'title is required' });
        }

        const db = getDB();
        const id = uuidv4();
        const now = new Date().toISOString();

        db.prepare(`
      INSERT INTO tasks (id, title, priority, status, due_date, subject, tags, created_at)
      VALUES (?, ?, ?, 'active', ?, ?, ?, ?)
    `).run(id, title, priority, dueDate, subject, JSON.stringify(tags), now);

        const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
        task.tags = JSON.parse(task.tags);

        res.status(201).json(task);
    } catch (err) {
        console.error('[Task] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Create Reminder (Apple Reminders via OpenClaw / osascript) ──────────────

app.post('/api/v1/create-reminder', async (req, res) => {
    try {
        const { title, dueDate, list = 'Reminders', preview = true } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'title is required' });
        }

        // Build AppleScript using property setters — avoids all locale date-parsing issues
        let appleScript;
        if (dueDate) {
            const d = new Date(dueDate);
            // AppleScript month constants are 1-indexed integers
            const yr = d.getFullYear();
            const mo = d.getMonth() + 1;   // JS months are 0-indexed
            const dy = d.getDate();
            const hr = d.getHours();
            const mn = d.getMinutes();

            appleScript = `tell application "Reminders"
  set myList to list "Reminders"
  set myDate to current date
  set year of myDate to ${yr}
  set month of myDate to ${mo}
  set day of myDate to ${dy}
  set hours of myDate to ${hr}
  set minutes of myDate to ${mn}
  set seconds of myDate to 0
  make new reminder at myList with properties {name:"${title}", due date:myDate}
end tell`;
        } else {
            appleScript = `tell application "Reminders"
  set myList to list "Reminders"
  make new reminder at myList with properties {name:"${title}"}
end tell`;
        }

        if (preview || process.env.OPENCLAW_TEST_MODE === 'true') {
            console.log('[Reminder] Preview mode — not executing');
            return res.json({
                status: 'preview',
                action: 'create_reminder',
                title,
                list,
                dueDate: dueDate || null,
                applescript_preview: appleScript,
                message: 'Preview only. Set preview=false to execute.',
            });
        }

        // Respond immediately, execute osascript in background
        res.json({
            status: 'creating',
            title,
            list,
            dueDate: dueDate || null,
            message: 'Reminder is being created in Apple Reminders...',
        });

        // Execute in background with timeout
        const { execFile } = await import('child_process');
        const child = execFile('osascript', ['-e', appleScript], { timeout: 10000 }, (err, stdout, stderr) => {
            if (err) {
                console.error(`[Reminder] Failed to create "${title}":`, err.message);
                if (stderr) console.error('[Reminder] stderr:', stderr);
            } else {
                console.log(`[Reminder] ✅ Created: "${title}" in list "${list}"`);
            }
        });
    } catch (err) {
        console.error('[Reminder] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Run Macro ───────────────────────────────────────────────────────────────

app.post('/api/v1/run-macro', async (req, res) => {
    try {
        const { macroId, params = {}, preview = true } = req.body;

        if (!macroId) {
            return res.status(400).json({ error: 'macroId is required' });
        }

        const result = await runMacro(macroId, params, { preview });
        res.json(result);
    } catch (err) {
        console.error('[Macro] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Undo Macro ──────────────────────────────────────────────────────────────

app.post('/api/v1/macro/:id/undo', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await undoMacroRun(id);
        res.json(result);
    } catch (err) {
        console.error('[Macro Undo] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Study Sessions ──────────────────────────────────────────────────────────

app.post('/api/v1/sessions', (req, res) => {
    try {
        const { subject, taskId, startTime, endTime, durationMinutes, notes } = req.body;
        if (!subject) return res.status(400).json({ error: 'subject is required' });

        const db = getDB();
        const id = uuidv4();
        const now = new Date().toISOString();

        db.prepare(`
      INSERT INTO sessions (id, task_id, subject, start_time, end_time, duration_minutes, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, taskId || null, subject, startTime || now, endTime || null, durationMinutes || 0, notes || null, now);

        res.status(201).json({ id, subject, durationMinutes, startTime: startTime || now });
    } catch (err) {
        console.error('[Sessions] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Subject Weekly Summary ──────────────────────────────────────────────────

app.get('/api/v1/subjects/weekly-summary', (req, res) => {
    try {
        const db = getDB();
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

        const rows = db.prepare(`
      SELECT subject, 
             SUM(duration_minutes) as total_minutes, 
             COUNT(*) as session_count,
             ROUND(AVG(duration_minutes), 1) as avg_duration
      FROM sessions 
      WHERE created_at >= ?
      GROUP BY subject 
      ORDER BY total_minutes DESC
    `).all(weekAgo);

        const totalMinutes = rows.reduce((sum, r) => sum + r.total_minutes, 0);

        res.json({
            weekStarting: weekAgo.slice(0, 10),
            totalMinutes,
            totalSessions: rows.reduce((sum, r) => sum + r.session_count, 0),
            avgSessionLength: totalMinutes > 0
                ? Math.round(totalMinutes / rows.reduce((s, r) => s + r.session_count, 0))
                : 0,
            subjects: rows,
        });
    } catch (err) {
        console.error('[Summary] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Overdue Tasks ───────────────────────────────────────────────────────────

app.get('/api/v1/tasks/overdue', (req, res) => {
    try {
        const db = getDB();
        const now = new Date().toISOString();

        const tasks = db.prepare(`
      SELECT * FROM tasks 
      WHERE status = 'active' AND due_date IS NOT NULL AND due_date < ?
      ORDER BY due_date ASC
    `).all(now);

        tasks.forEach(t => { t.tags = JSON.parse(t.tags || '[]'); });

        res.json({ overdue: tasks, count: tasks.length, checkedAt: now });
    } catch (err) {
        console.error('[Overdue] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Time Blocking: Schedule Preview ─────────────────────────────────────────

app.post('/api/v1/schedule', (req, res) => {
    try {
        const { taskId, startISO, endISO, title } = req.body;
        if (!startISO || !endISO) {
            return res.status(400).json({ error: 'startISO and endISO are required' });
        }

        const db = getDB();
        let task = null;
        if (taskId) {
            task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
        }

        const preview = [
            { action: 'create_scheduled_event', title: title || task?.title || 'Study Block', start: startISO, end: endISO },
        ];
        if (task) {
            preview.push({ action: 'update_task', taskId, newDue: startISO });
        }

        res.json({ preview, warnings: [] });
    } catch (err) {
        console.error('[Schedule] Error:', err.message);
        res.status(500).json({ error: err.message });
    }
});

// ─── Time Blocking: Execute Schedule ─────────────────────────────────────────

app.post('/api/v1/execute-schedule', (req, res) => {
    try {
        const { taskId, startISO, endISO, title } = req.body;
        if (!startISO || !endISO) {
            return res.status(400).json({ error: 'startISO and endISO are required' });
        }

        const db = getDB();
        const eventId = uuidv4();
        const now = new Date().toISOString();
        const eventTitle = title || 'Study Block';

        // Insert scheduled event — primary operation
        db.prepare(`
            INSERT INTO scheduled_events (id, task_id, title, start_time, end_time, subject, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
        `).run(eventId, taskId ? String(taskId) : null, eventTitle, startISO, endISO, null, now);

        // Update task due date — best effort, skip if task not in bridge DB
        if (taskId) {
            try {
                db.prepare(`UPDATE tasks SET due_date = ? WHERE id = ?`)
                    .run(startISO, String(taskId));
            } catch (updateErr) {
                console.warn('[Execute Schedule] Task update skipped (task may be Dexie-only):', updateErr.message);
            }
        }

        res.status(201).json({
            runId: eventId,
            status: 'executed',
            eventsCreated: [{ id: eventId, title: eventTitle, start: startISO, end: endISO }],
            undoHints: [
                { action: 'delete_event', eventId },
                ...(taskId ? [{ action: 'revert_task_due', taskId }] : []),
            ],
        });
    } catch (err) {
        console.error('[Execute Schedule] Error:', err.message, err.stack);
        res.status(500).json({ error: err.message });
    }
});

// ─── Start Server ────────────────────────────────────────────────────────────

async function start() {
    initDB();
    const server = app.listen(PORT, () => {
        console.log(`\n🎓 Scholar OS Bridge running on http://localhost:${PORT}`);
        console.log(`   Test mode: ${process.env.OPENCLAW_TEST_MODE === 'true' ? 'ON' : 'OFF'}`);
        console.log(`   Endpoints:`);
        console.log(`     GET  /health`);
        console.log(`     POST /api/v1/task`);
        console.log(`     POST /api/v1/create-reminder`);
        console.log(`     POST /api/v1/run-macro`);
        console.log(`     POST /api/v1/macro/:id/undo\n`);
    });

    // Keep the process alive (Node v25 ESM may exit otherwise)
    setInterval(() => { }, 1 << 30);

    // Graceful shutdown
    process.on('SIGTERM', () => { server.close(); process.exit(0); });
    process.on('SIGINT', () => { server.close(); process.exit(0); });
}

export { app };

if (process.env.NODE_ENV !== 'test') {
    start().catch(console.error);
}

