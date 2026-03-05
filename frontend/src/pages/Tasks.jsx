import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, Filter, ChevronDown, ChevronRight, Trash2 } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';
import TaskCard from '@/components/TaskCard';

const FILTERS = ['All', 'Active', 'Done'];

export default function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [filter, setFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newPriority, setNewPriority] = useState('medium');
    const [expandedId, setExpandedId] = useState(null);

    useEffect(() => {
        loadTasks();
    }, []);

    async function loadTasks() {
        await seedMockDataIfEmpty();
        const all = await db.tasks.toArray();
        setTasks(all);
    }

    const filtered = useMemo(() => {
        let result = tasks;
        if (filter === 'Active') result = result.filter((t) => t.status === 'active');
        if (filter === 'Done') result = result.filter((t) => t.status === 'done');
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter((t) => t.title.toLowerCase().includes(q));
        }
        return result;
    }, [tasks, filter, search]);

    async function handleCreate(e) {
        e.preventDefault();
        if (!newTitle.trim()) return;
        await db.tasks.add({
            title: newTitle.trim(),
            priority: newPriority,
            status: 'active',
            dueDate: null,
            subject: 'General',
            tags: [],
            createdAt: new Date().toISOString(),
        });
        setNewTitle('');
        setShowForm(false);
        loadTasks();
    }

    async function toggleComplete(id) {
        const task = tasks.find((t) => String(t.id) === id);
        if (!task) return;
        await db.tasks.update(Number(id), {
            status: task.status === 'done' ? 'active' : 'done',
        });
        loadTasks();
    }

    async function deleteTask(id) {
        await db.tasks.delete(Number(id));
        loadTasks();
    }

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Tasks</h1>
                    <p className="text-sm text-muted mt-1">{filtered.length} tasks</p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="h-10 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                     hover:bg-teal/90 active:scale-95 transition-all shadow-sm
                     flex items-center gap-2"
                >
                    <Plus size={16} /> New Task
                </button>
            </div>

            {/* Create Form */}
            {showForm && (
                <form onSubmit={handleCreate} className="card p-4 mb-6 flex gap-3 animate-slide-up">
                    <input
                        autoFocus
                        type="text" value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Task title…"
                        className="flex-1 h-10 px-3 rounded-lg bg-cream border border-border
                       text-sm focus:ring-2 focus:ring-teal/20 focus:border-teal"
                    />
                    <select
                        value={newPriority} onChange={(e) => setNewPriority(e.target.value)}
                        className="h-10 px-3 rounded-lg bg-cream border border-border text-sm"
                    >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                    </select>
                    <button type="submit"
                        className="h-10 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                       hover:bg-teal/90 active:scale-95 transition-all">
                        Add
                    </button>
                </form>
            )}

            {/* Filters + Search */}
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <div className="flex bg-cream-light border border-border rounded-lg p-0.5">
                    {FILTERS.map((f) => (
                        <button key={f}
                            onClick={() => setFilter(f)}
                            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all
                ${filter === f ? 'bg-teal text-white shadow-sm' : 'text-muted hover:text-ink'}`}
                        >
                            {f}
                        </button>
                    ))}
                </div>
                <div className="relative flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                        data-testid="tasks-search"
                        type="text" value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search tasks…"
                        className="w-full h-9 pl-8 pr-3 rounded-lg bg-cream-light border border-border
                       text-sm focus:ring-2 focus:ring-teal/20 focus:border-teal"
                    />
                </div>
            </div>

            {/* Task List */}
            <div className="space-y-2">
                {filtered.map((task) => (
                    <div key={task.id}>
                        <div className="flex items-center gap-2">
                            <button onClick={() => setExpandedId(expandedId === task.id ? null : task.id)}
                                className="text-muted hover:text-ink transition-colors p-1">
                                {expandedId === task.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                            </button>
                            <div className="flex-1">
                                <TaskCard
                                    id={String(task.id)}
                                    title={task.title}
                                    priority={task.priority}
                                    tags={task.tags || []}
                                    due={task.dueDate}
                                    onToggleComplete={toggleComplete}
                                />
                            </div>
                            <button onClick={() => deleteTask(task.id)}
                                className="text-muted hover:text-coral transition-colors p-2 opacity-0
                           group-hover:opacity-100">
                                <Trash2 size={14} />
                            </button>
                        </div>
                        {expandedId === task.id && (
                            <div className="ml-10 mt-2 mb-3 p-3 bg-cream-dark/50 rounded-lg animate-slide-up">
                                <p className="text-xs text-muted">
                                    <strong>Subject:</strong> {task.subject || 'General'} &nbsp;|&nbsp;
                                    <strong>Status:</strong> {task.status} &nbsp;|&nbsp;
                                    <strong>Created:</strong> {new Date(task.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                        )}
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-muted text-sm">No tasks found</p>
                        <button onClick={() => setShowForm(true)}
                            className="mt-3 text-teal text-sm font-medium hover:underline">
                            Create your first task
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
