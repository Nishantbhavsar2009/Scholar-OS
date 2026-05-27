import { useState, useEffect, useMemo } from 'react';
import { Plus, Search, ChevronDown, ChevronRight, Trash2, Bell, BellOff, Edit3, X, Tag } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';
import { createReminder, checkBridgeHealth } from '@/lib/bridge';
import { toast } from 'sonner';
import TaskCard from '@/components/TaskCard';
import NewTaskModal from '@/components/NewTaskModal';

const FILTERS = ['All', 'Active', 'Done'];
const PRIORITIES = ['low', 'medium', 'high'];
const CATEGORIES = ['Homework', 'Exam Prep', 'Project', 'Reading', 'Lab', 'Extracurricular', 'Personal', 'General'];
const SUGGESTED_TAGS = ['math', 'cs', 'physics', 'english', 'sat', 'reading', 'lab', 'review', 'writing', 'practice'];

export default function Tasks() {
    const [tasks, setTasks] = useState([]);
    const [filter, setFilter] = useState('Active');
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const [showForm, setShowForm] = useState(false);
    const [expandedId, setExpandedId] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [bridgeUp, setBridgeUp] = useState(false);
    const [showModal, setShowModal] = useState(false);

    // Form state
    const [form, setForm] = useState({
        title: '',
        priority: 'medium',
        dueDate: '',
        dueTime: '',
        category: 'General',
        tags: [],
        tagInput: '',
        syncReminder: false,
    });

    useEffect(() => {
        loadTasks();
        checkBridgeHealth().then((h) => setBridgeUp(h.status === 'ok'));
    }, []);

    async function loadTasks() {
        await seedMockDataIfEmpty();
        const all = await db.tasks.toArray();
        setTasks(all);
    }

    const categories = useMemo(() => {
        const cats = new Set(tasks.map((t) => t.category || 'General'));
        return ['All', ...CATEGORIES.filter((c) => cats.has(c) || CATEGORIES.includes(c))];
    }, [tasks]);

    const filtered = useMemo(() => {
        let result = tasks;
        if (filter === 'Active') result = result.filter((t) => t.status === 'active');
        if (filter === 'Done') result = result.filter((t) => t.status === 'done');
        if (categoryFilter !== 'All') result = result.filter((t) => (t.category || 'General') === categoryFilter);
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter((t) =>
                t.title.toLowerCase().includes(q) ||
                (t.tags || []).some((tag) => tag.toLowerCase().includes(q)) ||
                (t.category || '').toLowerCase().includes(q)
            );
        }
        return result;
    }, [tasks, filter, search, categoryFilter]);

    function resetForm() {
        setForm({ title: '', priority: 'medium', dueDate: '', dueTime: '', category: 'General', tags: [], tagInput: '', syncReminder: false });
    }

    function openCreateForm() {
        resetForm();
        setEditingId(null);
        setShowForm(true);
    }

    function openEditForm(task) {
        const [date, time] = (task.dueDate || '').split('T');
        setForm({
            title: task.title,
            priority: task.priority || 'medium',
            dueDate: date || '',
            dueTime: time ? time.slice(0, 5) : '',
            category: task.category || 'General',
            tags: task.tags || [],
            tagInput: '',
            syncReminder: false,
        });
        setEditingId(task.id);
        setShowForm(true);
    }

    function addTag(tag) {
        const t = tag.trim().toLowerCase();
        if (t && !form.tags.includes(t)) {
            setForm((f) => ({ ...f, tags: [...f.tags, t], tagInput: '' }));
        }
    }

    function removeTag(tag) {
        setForm((f) => ({ ...f, tags: f.tags.filter((t) => t !== tag) }));
    }

    function handleTagKeyDown(e) {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag(form.tagInput);
        }
        if (e.key === 'Backspace' && !form.tagInput && form.tags.length > 0) {
            setForm((f) => ({ ...f, tags: f.tags.slice(0, -1) }));
        }
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!form.title.trim()) return;

        const dueDate = form.dueDate
            ? (form.dueTime ? `${form.dueDate}T${form.dueTime}` : form.dueDate)
            : null;

        const taskData = {
            title: form.title.trim(),
            priority: form.priority,
            status: 'active',
            dueDate,
            subject: form.category,
            category: form.category,
            tags: form.tags,
            createdAt: new Date().toISOString(),
        };

        if (editingId) {
            await db.tasks.update(editingId, taskData);
            toast.success('Task updated');
        } else {
            await db.tasks.add(taskData);
            toast.success('Task created');
        }

        // Capture reminder intent before closing form
        const shouldSyncReminder = form.syncReminder && dueDate;
        const reminderTitle = form.title.trim();

        // Close form IMMEDIATELY
        resetForm();
        setShowForm(false);
        setEditingId(null);
        loadTasks();

        // Fire-and-forget Apple Reminders sync (non-blocking)
        if (shouldSyncReminder) {
            createReminder({
                title: reminderTitle,
                dueDate: dueDate,
                preview: false,
            }).then(() => {
                toast.success('📱 Reminder synced to Apple Reminders');
            }).catch((err) => {
                toast.error(`Reminder sync failed: ${err.message}`);
            });
        }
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

    const priorityColors = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            {/* New Task Modal */}
            <NewTaskModal open={showModal} onClose={() => setShowModal(false)} onCreated={loadTasks} />

            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Tasks</h1>
                    <p className="text-sm text-muted mt-1">{filtered.length} tasks</p>
                </div>
                <button onClick={() => setShowModal(true)}
                    className="h-10 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                     hover:bg-teal/90 active:scale-95 transition-all shadow-sm
                     flex items-center gap-2">
                    <Plus size={16} /> New Task
                </button>
            </div>

            {/* ─── Create / Edit Form ─── */}
            {showForm && (
                <form onSubmit={handleSubmit} className="card p-5 mb-6 animate-slide-up">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold text-ink">
                            {editingId ? 'Edit Task' : 'New Task'}
                        </h3>
                        <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-cream-dark">
                            <X size={14} className="text-muted" />
                        </button>
                    </div>

                    {/* Title */}
                    <input autoFocus type="text" value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="Task title…"
                        className="w-full h-10 px-3 rounded-lg bg-cream border border-border
                       text-sm focus:ring-2 focus:ring-teal/20 focus:border-teal mb-4" />

                    {/* Row 1: Priority + Category */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Priority
                            </label>
                            <div className="flex gap-1">
                                {PRIORITIES.map((p) => (
                                    <button key={p} type="button"
                                        onClick={() => setForm({ ...form, priority: p })}
                                        className={`flex-1 h-9 rounded-lg text-xs font-semibold capitalize transition-all
                      ${form.priority === p
                                                ? `${priorityColors[p]} text-white`
                                                : 'bg-cream-light border border-border text-muted hover:text-ink'}`}>
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Category
                            </label>
                            <select value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20">
                                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* Row 2: Due Date + Due Time */}
                    <div className="grid grid-cols-2 gap-3 mb-4">
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Due Date
                            </label>
                            <input type="date" value={form.dueDate}
                                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Due Time
                            </label>
                            <input type="time" value={form.dueTime}
                                onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                    </div>

                    {/* Tags */}
                    <div className="mb-4">
                        <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                            Tags
                        </label>
                        <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg bg-cream border border-border
                            min-h-[38px] focus-within:ring-2 focus-within:ring-teal/20 focus-within:border-teal">
                            {form.tags.map((tag) => (
                                <span key={tag}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full
                             bg-steel/10 text-steel text-[10px] font-semibold uppercase tracking-wider">
                                    {tag}
                                    <button type="button" onClick={() => removeTag(tag)}
                                        className="hover:text-coral transition-colors">
                                        <X size={10} />
                                    </button>
                                </span>
                            ))}
                            <input
                                type="text" value={form.tagInput}
                                onChange={(e) => setForm({ ...form, tagInput: e.target.value })}
                                onKeyDown={handleTagKeyDown}
                                placeholder={form.tags.length === 0 ? 'Type and press Enter…' : ''}
                                className="flex-1 min-w-[80px] h-6 bg-transparent text-xs outline-none" />
                        </div>
                        {/* Suggested tags */}
                        <div className="flex flex-wrap gap-1 mt-2">
                            {SUGGESTED_TAGS
                                .filter((t) => !form.tags.includes(t))
                                .slice(0, 6)
                                .map((tag) => (
                                    <button key={tag} type="button" onClick={() => addTag(tag)}
                                        className="px-2 py-0.5 rounded-full border border-border text-[9px] font-semibold
                               uppercase tracking-wider text-muted hover:bg-steel/10 hover:text-steel
                               transition-colors">
                                        + {tag}
                                    </button>
                                ))}
                        </div>
                    </div>

                    {/* Apple Reminders Sync */}
                    {form.dueDate && (
                        <label className="flex items-center gap-3 mb-4 p-3 rounded-lg bg-cream-dark/30 cursor-pointer">
                            <button type="button"
                                onClick={() => setForm({ ...form, syncReminder: !form.syncReminder })}
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0 transition-colors
                  ${form.syncReminder ? 'bg-teal border-teal' : 'border-border'}`}>
                                {form.syncReminder && <Bell size={10} className="text-white" />}
                            </button>
                            <div>
                                <p className="text-sm font-medium text-ink">Sync to Apple Reminders</p>
                                <p className="text-[10px] text-muted">
                                    {bridgeUp
                                        ? 'Creates a reminder in Apple Reminders app'
                                        : '⚠️ Bridge offline — start backend to enable'}
                                </p>
                            </div>
                        </label>
                    )}

                    {/* Submit */}
                    <div className="flex gap-3">
                        <button type="submit"
                            className="h-9 px-5 rounded-btn bg-teal text-white text-sm font-semibold
                         hover:bg-teal/90 active:scale-95 transition-all">
                            {editingId ? 'Save Changes' : 'Create Task'}
                        </button>
                        <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}
                            className="h-9 px-4 rounded-btn bg-cream-dark text-ink text-sm font-medium
                         hover:bg-cream-dark/80 active:scale-95 transition-all">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* ─── Filters + Search ─── */}
            <div className="flex flex-col gap-3 mb-6">
                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Status Filters */}
                    <div className="flex bg-cream-light border border-border rounded-lg p-0.5">
                        {FILTERS.map((f) => (
                            <button key={f} onClick={() => setFilter(f)}
                                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all
                  ${filter === f ? 'bg-teal text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
                                {f}
                            </button>
                        ))}
                    </div>
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                        <input data-testid="tasks-search" type="text" value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search tasks, tags, categories…"
                            className="w-full h-9 pl-8 pr-3 rounded-lg bg-cream-light border border-border
                         text-sm focus:ring-2 focus:ring-teal/20 focus:border-teal" />
                    </div>
                </div>

                {/* Category Filter */}
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {categories.map((c) => (
                        <button key={c} onClick={() => setCategoryFilter(c)}
                            className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-full
                         whitespace-nowrap transition-all flex items-center gap-1
                ${categoryFilter === c
                                    ? 'bg-steel/15 text-steel border border-steel/20'
                                    : 'bg-cream-light border border-border text-muted hover:text-ink'}`}>
                            {c !== 'All' && <Tag size={9} />}
                            {c}
                        </button>
                    ))}
                </div>
            </div>

            {/* ─── Task List ─── */}
            <div className="space-y-2">
                {filtered.map((task) => (
                    <div key={task.id} className="group">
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
                                    category={task.category}
                                    status={task.status}
                                    onToggleComplete={toggleComplete}
                                />
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => openEditForm(task)}
                                    className="text-muted hover:text-steel transition-colors p-1.5">
                                    <Edit3 size={13} />
                                </button>
                                <button onClick={() => deleteTask(task.id)}
                                    className="text-muted hover:text-coral transition-colors p-1.5">
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        </div>
                        {expandedId === task.id && (
                            <div className="ml-10 mt-2 mb-3 p-3 bg-cream-dark/50 rounded-lg animate-slide-up">
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                    <div>
                                        <p className="font-semibold text-muted uppercase tracking-widest text-[9px] mb-0.5">Category</p>
                                        <p className="text-ink font-medium">{task.category || 'General'}</p>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-muted uppercase tracking-widest text-[9px] mb-0.5">Priority</p>
                                        <span className={`inline-flex items-center gap-1 text-xs font-semibold capitalize
                      ${task.priority === 'high' ? 'text-coral' : task.priority === 'low' ? 'text-teal' : 'text-steel'}`}>
                                            <span className={`w-2 h-2 rounded-full ${priorityColors[task.priority]}`} />
                                            {task.priority}
                                        </span>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-muted uppercase tracking-widest text-[9px] mb-0.5">Due</p>
                                        <p className="text-ink font-medium">
                                            {task.dueDate
                                                ? new Date(task.dueDate).toLocaleString('en-US', {
                                                    month: 'short', day: 'numeric',
                                                    ...(task.dueDate.includes('T') ? { hour: 'numeric', minute: '2-digit' } : {}),
                                                })
                                                : '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-muted uppercase tracking-widest text-[9px] mb-0.5">Status</p>
                                        <p className="text-ink font-medium capitalize">{task.status}</p>
                                    </div>
                                </div>
                                {(task.tags || []).length > 0 && (
                                    <div className="mt-3 pt-3 border-t border-border/30">
                                        <p className="font-semibold text-muted uppercase tracking-widest text-[9px] mb-1.5">Tags</p>
                                        <div className="flex flex-wrap gap-1">
                                            {task.tags.map((tag) => (
                                                <span key={tag}
                                                    className="px-2 py-0.5 rounded-full bg-steel/10 text-steel
                                     text-[9px] font-semibold uppercase tracking-wider">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="text-center py-16">
                        <p className="text-muted text-sm">No tasks found</p>
                        <button onClick={openCreateForm}
                            className="mt-3 text-teal text-sm font-medium hover:underline">
                            Create your first task
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
