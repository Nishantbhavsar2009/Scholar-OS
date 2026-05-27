/**
 * Bridge API Client
 * Communicates with the local Mac bridge (Express server on port 3001).
 * All network calls go through this module.
 */

const BRIDGE_URL = import.meta.env.VITE_BRIDGE_URL || 'http://localhost:3001';

/**
 * Check bridge health and OpenClaw availability.
 * @returns {Promise<{status: string, openclaw_available: boolean}>}
 */
export async function checkBridgeHealth() {
    try {
        const res = await fetch(`${BRIDGE_URL}/health`);
        if (!res.ok) throw new Error(`Bridge returned ${res.status}`);
        return await res.json();
    } catch (err) {
        return { status: 'offline', openclaw_available: false, error: err.message };
    }
}

/**
 * Create a task via the bridge (stores in SQLite).
 * @param {{ title: string, priority?: string, dueDate?: string, subject?: string }} task
 */
export async function createTask(task) {
    const res = await fetch(`${BRIDGE_URL}/api/v1/task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(task),
    });
    if (!res.ok) throw new Error(`Failed to create task: ${res.status}`);
    return res.json();
}

/**
 * Create an Apple Reminder via the bridge (preview mode by default).
 * @param {{ title: string, dueDate?: string, list?: string, preview?: boolean }} reminder
 */
export async function createReminder(reminder) {
    const res = await fetch(`${BRIDGE_URL}/api/v1/create-reminder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...reminder, preview: reminder.preview ?? true }),
    });
    if (!res.ok) throw new Error(`Failed to create reminder: ${res.status}`);
    return res.json();
}

/**
 * Run a macro via the bridge, falling back to offline queue.
 * @param {{ macroId: string, params?: object, preview?: boolean }} payload
 */
export async function runMacro(payload) {
    try {
        const res = await fetch(`${BRIDGE_URL}/api/v1/run-macro`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, preview: payload.preview ?? true }),
        });
        if (!res.ok) throw new Error(`Failed to run macro: ${res.status}`);
        return await res.json();
    } catch (err) {
        if (!payload.preview && (err.message.includes('Failed to fetch') || err.message.includes('NetworkError') || err.message.includes('Load failed'))) {
            const { db } = await import('./db');
            await db.macroQueue.add({
                macroId: payload.macroId,
                params: payload.params || {},
                createdAt: new Date().toISOString(),
                status: 'pending'
            });
            return {
                status: 'queued_offline',
                message: 'Bridge is offline. Action queued for later.',
            };
        }
        throw err;
    }
}

/**
 * Undo a previous macro run.
 * @param {string} runId
 */
export async function undoMacro(runId) {
    const res = await fetch(`${BRIDGE_URL}/api/v1/macro/${runId}/undo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
    });
    if (!res.ok) throw new Error(`Failed to undo macro: ${res.status}`);
    return res.json();
}

/**
 * Log a study session to the bridge.
 * @param {{ subject: string, taskId?: string, startTime?: string, endTime?: string, durationMinutes: number, notes?: string }} session
 */
export async function logSession(session) {
    try {
        const res = await fetch(`${BRIDGE_URL}/api/v1/sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(session),
        });
        if (!res.ok) throw new Error(`Failed to log session: ${res.status}`);
        return res.json();
    } catch (err) {
        console.warn('[Bridge] Session log failed (bridge offline?):', err.message);
        return null;
    }
}

/**
 * Preview a time block scheduling action.
 * @param {{ taskId?: string, startISO: string, endISO: string, title?: string }} data
 */
export async function schedulePreview(data) {
    const res = await fetch(`${BRIDGE_URL}/api/v1/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Schedule preview failed: ${res.status}`);
    return res.json();
}

/**
 * Execute a time block scheduling action.
 * @param {{ taskId?: string, startISO: string, endISO: string, title?: string }} data
 */
export async function scheduleExecute(data) {
    const res = await fetch(`${BRIDGE_URL}/api/v1/execute-schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`Schedule execute failed: ${res.status}`);
    return res.json();
}

/**
 * Get overdue tasks from the bridge.
 */
export async function getOverdueTasks() {
    try {
        const res = await fetch(`${BRIDGE_URL}/api/v1/tasks/overdue`);
        if (!res.ok) throw new Error(`Overdue fetch failed: ${res.status}`);
        return res.json();
    } catch (err) {
        console.warn('[Bridge] Overdue fetch failed:', err.message);
        return { overdue: [], count: 0 };
    }
}

