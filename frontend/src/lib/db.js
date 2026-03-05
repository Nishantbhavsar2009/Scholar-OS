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

    // Seed default subjects
    const subjectCount = await db.subjects.count();
    if (subjectCount === 0) {
        await db.subjects.bulkAdd([
            { name: 'Physics', color: '#44A194' },
            { name: 'Chemistry', color: '#EC8F8D' },
            { name: 'Math', color: '#537D96' },
            { name: 'Coding', color: '#6C5CE7' },
            { name: 'SAT Prep', color: '#FDCB6E' },
        ]);
    }
}

export default db;
