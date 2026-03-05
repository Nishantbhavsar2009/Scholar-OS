import { useState, useEffect } from 'react';
import { db, seedMockDataIfEmpty } from '@/lib/db';

const QUADRANTS = [
    { id: 'urgent-important', title: 'Do First', subtitle: 'Urgent & Important', color: 'border-coral', bg: 'bg-coral/5' },
    { id: 'not-urgent-important', title: 'Schedule', subtitle: 'Important, Not Urgent', color: 'border-teal', bg: 'bg-teal/5' },
    { id: 'urgent-not-important', title: 'Delegate', subtitle: 'Urgent, Not Important', color: 'border-steel', bg: 'bg-steel/5' },
    { id: 'not-urgent-not-important', title: 'Eliminate', subtitle: 'Neither', color: 'border-muted', bg: 'bg-muted/5' },
];

// Simple priority → quadrant mapping
const PRIORITY_QUADRANT = { high: 'urgent-important', medium: 'not-urgent-important', low: 'not-urgent-not-important' };

export default function Eisenhower() {
    const [tasks, setTasks] = useState([]);
    const [draggedTask, setDraggedTask] = useState(null);
    const [dragOverQuadrant, setDragOverQuadrant] = useState(null);

    useEffect(() => { loadTasks(); }, []);

    async function loadTasks() {
        await seedMockDataIfEmpty();
        const all = await db.tasks.where('status').equals('active').toArray();
        setTasks(all.map((t) => ({
            ...t,
            quadrant: t.eisenhowerQuadrant || PRIORITY_QUADRANT[t.priority] || 'not-urgent-important',
        })));
    }

    function getQuadrantTasks(quadrantId) {
        return tasks.filter((t) => t.quadrant === quadrantId);
    }

    function handleDragStart(e, task) {
        setDraggedTask(task);
        e.dataTransfer.effectAllowed = 'move';
    }

    function handleDragOver(e, quadrantId) {
        e.preventDefault();
        setDragOverQuadrant(quadrantId);
    }

    async function handleDrop(e, quadrantId) {
        e.preventDefault();
        setDragOverQuadrant(null);
        if (!draggedTask) return;
        await db.tasks.update(draggedTask.id, { eisenhowerQuadrant: quadrantId });
        setDraggedTask(null);
        loadTasks();
    }

    const priorityDot = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink mb-2">
                Eisenhower Matrix
            </h1>
            <p className="text-sm text-muted mb-6">Drag tasks between quadrants to prioritize</p>

            {/* 2×2 Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {QUADRANTS.map((q) => {
                    const qTasks = getQuadrantTasks(q.id);
                    return (
                        <div
                            key={q.id}
                            className={`rounded-xl border-2 ${q.color} ${q.bg} p-4 min-h-[220px]
                transition-all ${dragOverQuadrant === q.id ? 'ring-2 ring-teal/30 scale-[1.01]' : ''}`}
                            onDragOver={(e) => handleDragOver(e, q.id)}
                            onDragLeave={() => setDragOverQuadrant(null)}
                            onDrop={(e) => handleDrop(e, q.id)}
                        >
                            <div className="mb-3">
                                <h3 className="text-sm font-bold text-ink">{q.title}</h3>
                                <p className="text-[10px] font-medium text-muted uppercase tracking-widest">{q.subtitle}</p>
                            </div>
                            <div className="space-y-2">
                                {qTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, task)}
                                        className="card p-3 cursor-grab active:cursor-grabbing
                               hover:-translate-y-0.5 transition-all"
                                    >
                                        <div className="flex items-center gap-2">
                                            <div className={`w-2 h-2 rounded-full flex-shrink-0 ${priorityDot[task.priority] || 'bg-muted'}`} />
                                            <span className="text-sm font-medium text-ink truncate">{task.title}</span>
                                        </div>
                                    </div>
                                ))}
                                {qTasks.length === 0 && (
                                    <p className="text-xs text-muted/50 text-center py-6">Drop tasks here</p>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
