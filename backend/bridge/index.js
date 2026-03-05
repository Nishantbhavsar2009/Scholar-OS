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

app.post('/api/v1/create-reminder', (req, res) => {
    try {
        const { title, dueDate, list = 'Reminders', preview = true } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'title is required' });
        }

        // Build the AppleScript command that would be executed
        const dueDateClause = dueDate
            ? ` with due date date "${new Date(dueDate).toLocaleDateString('en-US')}"`
            : '';
        const appleScript = `tell application "Reminders"
  tell list "${list}"
    make new reminder with properties {name:"${title}"${dueDateClause}}
  end tell
end tell`;

        if (preview || process.env.OPENCLAW_TEST_MODE === 'true') {
            // Preview mode — return what WOULD happen without executing
            console.log('[Reminder] Preview mode — not executing');
            return res.json({
                status: 'preview',
                action: 'create_reminder',
                title,
                list,
                dueDate: dueDate || null,
                applescript_preview: appleScript,
                message: 'This is a preview. Set preview=false and OPENCLAW_TEST_MODE=false to execute.',
            });
        }

        // TODO: Actual execution via osascript
        // const { execSync } = await import('child_process');
        // execSync(`osascript -e '${appleScript}'`);

        res.json({
            status: 'created',
            title,
            list,
            dueDate: dueDate || null,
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

// ─── Start Server ────────────────────────────────────────────────────────────

async function start() {
    initDB();
    app.listen(PORT, () => {
        console.log(`\n🎓 Scholar OS Bridge running on http://localhost:${PORT}`);
        console.log(`   Test mode: ${process.env.OPENCLAW_TEST_MODE === 'true' ? 'ON' : 'OFF'}`);
        console.log(`   Endpoints:`);
        console.log(`     GET  /health`);
        console.log(`     POST /api/v1/task`);
        console.log(`     POST /api/v1/create-reminder`);
        console.log(`     POST /api/v1/run-macro`);
        console.log(`     POST /api/v1/macro/:id/undo\n`);
    });
}

start().catch(console.error);
