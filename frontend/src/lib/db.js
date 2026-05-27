/**
 * Dexie (IndexedDB) Database for Scholar OS
 * Local-first data persistence — all data stays on-device.
 */
import Dexie from 'dexie';

export const db = new Dexie('ScholarOS');

db.version(1).stores({
    tasks: '++id, title, priority, status, dueDate, subject, createdAt',
    habits: '++id, name, streak, createdAt',
    habitEntries: '++id, habitId, date, completed',
    focusSessions: '++id, subject, duration, quality, startedAt',
    exams: '++id, name, date, subject',
});

// v2: add category index to tasks
db.version(2).stores({
    tasks: '++id, title, priority, status, dueDate, subject, category, createdAt',
});

// v3: add subjects catalog + macro queue
db.version(3).stores({
    subjects: '++id, name, color',
    macroQueue: '++id, macroId, params, createdAt, status',
});

// v4: Google Calendar sync and native events
db.version(4).stores({
    calendarEvents: '++id, title, startISO, endISO, source, googleEventId, syncState, conflictState',
    googleSyncConfig: 'id, googleConnected, syncMode, lastSyncAt'
});

/**
 * Seed mock data if database is empty.
 * Called on first launch to populate the dashboard.
 */
export async function seedMockDataIfEmpty() {
    // Disabled auto-seeding: user wants a completely clean slate
    return;
}


export default db;
