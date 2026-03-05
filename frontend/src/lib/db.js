/**
 * Dexie (IndexedDB) Database for Scholar OS
 * Local-first data persistence — all data stays on-device.
 */
import Dexie from 'dexie';

export const db = new Dexie('ScholarOS');

db.version(1).stores({
    // Tasks table
    tasks: '++id, title, priority, status, dueDate, subject, createdAt',

    // Habits table
    habits: '++id, name, streak, createdAt',

    // Habit entries (daily check-ins)
    habitEntries: '++id, habitId, date, completed',

    // Focus sessions (Pomodoro)
    focusSessions: '++id, subject, duration, quality, startedAt',

    // Exam plans
    exams: '++id, name, date, subject',
});

/**
 * Seed mock data if database is empty.
 * Called on first launch to populate the dashboard.
 */
export async function seedMockDataIfEmpty() {
    const taskCount = await db.tasks.count();
    if (taskCount > 0) return;

    await db.tasks.bulkAdd([
        {
            title: 'SAT Math Practice — Algebra II',
            priority: 'high',
            status: 'active',
            dueDate: '2025-03-10',
            subject: 'SAT Prep',
            tags: ['math', 'sat'],
            createdAt: new Date().toISOString(),
        },
        {
            title: 'Read AP CS Chapter 7 — Recursion',
            priority: 'medium',
            status: 'active',
            dueDate: '2025-03-08',
            subject: 'CS',
            tags: ['cs', 'reading'],
            createdAt: new Date().toISOString(),
        },
        {
            title: 'Physics Lab Report — Wave Optics',
            priority: 'high',
            status: 'active',
            dueDate: '2025-03-12',
            subject: 'Physics',
            tags: ['physics', 'lab'],
            createdAt: new Date().toISOString(),
        },
        {
            title: 'Basketball Training Notes',
            priority: 'low',
            status: 'done',
            dueDate: null,
            subject: 'Extracurricular',
            tags: ['basketball'],
            createdAt: new Date().toISOString(),
        },
    ]);

    await db.habits.bulkAdd([
        { name: 'Morning Reading (30 min)', streak: 15, createdAt: new Date().toISOString() },
        { name: 'Math Practice', streak: 8, createdAt: new Date().toISOString() },
        { name: 'Code 1 hour', streak: 22, createdAt: new Date().toISOString() },
        { name: 'Journal', streak: 5, createdAt: new Date().toISOString() },
    ]);
}

export default db;
