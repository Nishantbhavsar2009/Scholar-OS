import { useState, useEffect } from 'react';
import { Plus, GripVertical } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';

const COLUMNS = [
    { id: 'backlog', title: 'Backlog', color: 'bg-muted' },
    { id: 'todo', title: 'To Do', color: 'bg-steel' },
    { id: 'in-progress', title: 'In Progress', color: 'bg-teal' },
    { id: 'review', title: 'Review', color: 'bg-coral' },
    { id: 'done', title: 'Done', color: 'bg-teal' },
];

const BOARDS = ['SAT Prep', 'CS Projects', 'School Work'];

// Map task status to kanban columns
const STATUS_TO_COLUMN = {
    active: 'todo',
    done: 'done',
};

export default function Kanban() {
    const [tasks, setTasks] = useState([]);
    const [board, setBoard] = useState(BOARDS[0]);
    const [draggedTask, setDraggedTask] = useState(null);
    const [dragOverColumn, setDragOverColumn] = useState(null);

    useEffect(() => { loadTasks(); }, []);

    async function loadTasks() {
        await seedMockDataIfEmpty();
        const all = await db.tasks.toArray();
        // Assign column based on status (simple mapping for now)
        setTasks(all.map((t) => ({
            ...t,
            column: t.kanbanColumn || STATUS_TO_COLUMN[t.status] || 'todo',
        })));
    }

    function getColumnTasks(columnId) {
        return tasks.filter((t) => t.column === columnId);
    }

    function handleDragStart(e, task) {
        setDraggedTask(task);
        e.dataTransfer.effectAllowed = 'move';
    }

    function handleDragOver(e, columnId) {
        e.preventDefault();
        setDragOverColumn(columnId);
    }

    async function handleDrop(e, columnId) {
        e.preventDefault();
        setDragOverColumn(null);
        if (!draggedTask) return;

        const newStatus = columnId === 'done' ? 'done' : 'active';
        await db.tasks.update(draggedTask.id, {
            status: newStatus,
            kanbanColumn: columnId,
        });
        setDraggedTask(null);
        loadTasks();
    }

    const priorityDot = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Kanban</h1>
                </div>
                <div className="flex gap-2">
                    {BOARDS.map((b) => (
                        <button key={b}
                            onClick={() => setBoard(b)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
                ${board === b ? 'bg-teal text-white' : 'bg-cream-light border border-border text-muted hover:text-ink'}`}
                        >
                            {b}
                        </button>
                    ))}
                </div>
            </div>

            {/* Columns */}
            <div className="flex gap-4 overflow-x-auto pb-4">
                {COLUMNS.map((col) => {
                    const colTasks = getColumnTasks(col.id);
                    return (
                        <div
                            key={col.id}
                            className={`flex-shrink-0 w-64 rounded-xl p-3 transition-colors
                ${dragOverColumn === col.id ? 'bg-teal/5 ring-2 ring-teal/20' : 'bg-cream-light/50'}`}
                            onDragOver={(e) => handleDragOver(e, col.id)}
                            onDragLeave={() => setDragOverColumn(null)}
                            onDrop={(e) => handleDrop(e, col.id)}
                        >
                            {/* Column Header */}
                            <div className="flex items-center gap-2 mb-3 px-1">
                                <div className={`w-2.5 h-2.5 rounded-full ${col.color}`} />
                                <h3 className="text-xs font-semibold uppercase tracking-widest text-muted">
                                    {col.title}
                                </h3>
                                <span className="ml-auto text-[10px] font-bold text-muted bg-cream-dark px-1.5 py-0.5 rounded-full">
                                    {colTasks.length}
                                </span>
                            </div>

                            {/* Cards */}
                            <div className="space-y-2 min-h-[200px]">
                                {colTasks.map((task) => (
                                    <div
                                        key={task.id}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, task)}
                                        className="card p-3 cursor-grab active:cursor-grabbing
                               hover:-translate-y-0.5 transition-all group"
                                    >
                                        <div className="flex items-start gap-2">
                                            <GripVertical size={14} className="text-muted/40 mt-0.5 flex-shrink-0
                                                         group-hover:text-muted transition-colors" />
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium text-ink truncate">{task.title}</p>
                                                <div className="flex items-center gap-2 mt-2">
                                                    <div className={`w-2 h-2 rounded-full ${priorityDot[task.priority] || 'bg-muted'}`} />
                                                    {(task.tags || []).slice(0, 1).map((tag) => (
                                                        <span key={tag}
                                                            className="text-[9px] font-semibold uppercase tracking-wider
                                         text-steel bg-steel/10 px-1.5 py-0.5 rounded-full">
                                                            {tag}
                                                        </span>
                                                    ))}
                                                    {task.dueDate && (
                                                        <span className="text-[10px] font-mono text-muted ml-auto">
                                                            {new Date(task.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
