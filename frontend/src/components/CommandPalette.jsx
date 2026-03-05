import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, ListTodo, Columns3, Calendar, GanttChart,
    Grid2X2, Timer, Sparkles, BarChart3, Settings, Search,
    Plus, Play, RotateCcw, BookOpen, History,
} from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';

/**
 * CommandPalette Component
 * Opens via ⌘K (desktop) or search button (mobile).
 *
 * Groups: Navigate, Actions, Tasks (search results)
 * Keyboard: ⌘K toggle, ESC close, ↑↓ navigate, Enter select
 */

const NAV_ITEMS = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/', shortcut: 'D' },
    { label: 'Tasks', icon: ListTodo, path: '/tasks', shortcut: 'T' },
    { label: 'Kanban Board', icon: Columns3, path: '/kanban', shortcut: 'K' },
    { label: 'Calendar', icon: Calendar, path: '/calendar', shortcut: 'C' },
    { label: 'Timeline', icon: GanttChart, path: '/timeline' },
    { label: 'Eisenhower Matrix', icon: Grid2X2, path: '/eisenhower' },
    { label: 'Focus / Pomodoro', icon: Timer, path: '/pomodoro', shortcut: 'P' },
    { label: 'Habits', icon: Sparkles, path: '/habits' },
    { label: 'Analytics', icon: BarChart3, path: '/stats' },
    { label: 'Weekly Review', icon: BookOpen, path: '/weekly-review', shortcut: 'W' },
    { label: 'Study History', icon: History, path: '/study-history' },
    { label: 'Macros', icon: RotateCcw, path: '/macros', shortcut: 'M' },
    { label: 'Settings', icon: Settings, path: '/settings', shortcut: 'S' },
];

const ACTION_ITEMS = [
    { label: 'Create New Task', icon: Plus, shortcut: 'N', action: 'create-task' },
    { label: 'Start Focus Session', icon: Play, shortcut: 'F', action: 'start-timer' },
    { label: 'Run Weekly Reset', icon: RotateCcw, action: 'weekly-reset' },
    { label: 'Open Weekly Review', icon: BookOpen, action: 'weekly-review' },
];

export default function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [taskResults, setTaskResults] = useState([]);
    const [selectedIdx, setSelectedIdx] = useState(0);
    const [showQuickTask, setShowQuickTask] = useState(false);
    const [quickTitle, setQuickTitle] = useState('');
    const inputRef = useRef(null);
    const quickRef = useRef(null);
    const navigate = useNavigate();

    // ⌘K shortcut
    useEffect(() => {
        function handleKeyDown(e) {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
            if (e.key === 'Escape') {
                if (showQuickTask) {
                    setShowQuickTask(false);
                } else {
                    setOpen(false);
                }
            }
        }
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [showQuickTask]);

    // Auto-focus input when opened
    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 100);
            setQuery('');
            setTaskResults([]);
            setSelectedIdx(0);
            setShowQuickTask(false);
        }
    }, [open]);

    // Search tasks when query changes
    useEffect(() => {
        if (!query.trim() || query.length < 2) {
            setTaskResults([]);
            return;
        }
        const q = query.toLowerCase();
        db.tasks
            .filter((t) => t.title.toLowerCase().includes(q) || (t.tags || []).some((tag) => tag.includes(q)))
            .limit(5)
            .toArray()
            .then(setTaskResults);
    }, [query]);

    const filteredNav = NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
    );
    const filteredActions = ACTION_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
    );

    async function handleAction(action) {
        switch (action) {
            case 'create-task':
                setShowQuickTask(true);
                setTimeout(() => quickRef.current?.focus(), 100);
                return;
            case 'start-timer':
                navigate('/pomodoro');
                break;
            case 'weekly-reset':
                navigate('/macros');
                toast.info('Select "Weekly Reset" macro to run');
                break;
            case 'weekly-review':
                navigate('/weekly-review');
                break;
        }
        setOpen(false);
    }

    async function handleQuickCreate(e) {
        e.preventDefault();
        if (!quickTitle.trim()) return;
        await db.tasks.add({
            title: quickTitle.trim(),
            priority: 'medium',
            status: 'active',
            dueDate: null,
            subject: 'General',
            category: 'General',
            tags: [],
            createdAt: new Date().toISOString(),
        });
        toast.success(`Task created: ${quickTitle.trim()}`);
        setQuickTitle('');
        setShowQuickTask(false);
        setOpen(false);
    }

    function handleKeyNav(e) {
        const totalItems = filteredNav.length + filteredActions.length + taskResults.length;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIdx((i) => (i + 1) % Math.max(1, totalItems));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIdx((i) => (i - 1 + totalItems) % Math.max(1, totalItems));
        }
    }

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]"
            role="dialog"
            aria-label="Command palette"
            data-testid="command-palette"
        >
            {/* Backdrop */}
            <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm"
                onClick={() => setOpen(false)} />

            {/* Palette */}
            <div className="relative w-full max-w-lg mx-4 card border border-border/50 shadow-2xl
                      rounded-xl overflow-hidden animate-slide-up">

                {/* Quick Task Inline Create */}
                {showQuickTask ? (
                    <form onSubmit={handleQuickCreate} className="p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
                            Quick Create Task
                        </p>
                        <div className="flex gap-2">
                            <input ref={quickRef} type="text" value={quickTitle}
                                onChange={(e) => setQuickTitle(e.target.value)}
                                placeholder="Task title…"
                                className="flex-1 h-10 px-3 rounded-lg bg-cream border border-border
                                           text-sm focus:ring-2 focus:ring-teal/20" />
                            <button type="submit"
                                className="h-10 px-4 rounded-lg bg-teal text-white text-sm font-semibold">
                                Create
                            </button>
                        </div>
                        <p className="text-[10px] text-muted mt-2">Press ESC to cancel</p>
                    </form>
                ) : (
                    <>
                        {/* Search input */}
                        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                            <Search size={16} className="text-muted flex-shrink-0" />
                            <input
                                ref={inputRef}
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={handleKeyNav}
                                placeholder="Search pages, actions, or tasks…"
                                className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted/70 outline-none"
                                data-testid="command-palette-input"
                            />
                            <kbd className="text-[10px] font-mono text-muted bg-cream-dark px-1.5 py-0.5 rounded">
                                ESC
                            </kbd>
                        </div>

                        {/* Results */}
                        <div className="max-h-[380px] overflow-y-auto p-2">
                            {/* Navigate group */}
                            {filteredNav.length > 0 && (
                                <>
                                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted px-3 py-2">
                                        Navigate
                                    </p>
                                    {filteredNav.map((item) => (
                                        <button key={item.path}
                                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                                                     hover:bg-cream-dark transition-colors text-left group"
                                            onClick={() => { navigate(item.path); setOpen(false); }}>
                                            <item.icon size={16} className="text-muted group-hover:text-teal transition-colors" />
                                            <span className="flex-1 text-sm font-medium text-ink">{item.label}</span>
                                            {item.shortcut && (
                                                <kbd className="text-[10px] font-mono text-muted bg-cream px-1.5 py-0.5 rounded">
                                                    {item.shortcut}
                                                </kbd>
                                            )}
                                        </button>
                                    ))}
                                </>
                            )}

                            {/* Actions group */}
                            {filteredActions.length > 0 && (
                                <>
                                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted px-3 py-2 mt-1">
                                        Actions
                                    </p>
                                    {filteredActions.map((item) => (
                                        <button key={item.label}
                                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                                                     hover:bg-cream-dark transition-colors text-left group"
                                            onClick={() => handleAction(item.action)}>
                                            <item.icon size={16} className="text-muted group-hover:text-teal transition-colors" />
                                            <span className="flex-1 text-sm font-medium text-ink">{item.label}</span>
                                            {item.shortcut && (
                                                <kbd className="text-[10px] font-mono text-muted bg-cream px-1.5 py-0.5 rounded">
                                                    {item.shortcut}
                                                </kbd>
                                            )}
                                        </button>
                                    ))}
                                </>
                            )}

                            {/* Task search results */}
                            {taskResults.length > 0 && (
                                <>
                                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted px-3 py-2 mt-1">
                                        Tasks
                                    </p>
                                    {taskResults.map((task) => (
                                        <button key={task.id}
                                            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                                                     hover:bg-cream-dark transition-colors text-left"
                                            onClick={() => { navigate('/tasks'); setOpen(false); }}>
                                            <ListTodo size={14} className="text-muted" />
                                            <span className="flex-1 text-sm text-ink truncate">{task.title}</span>
                                            <span className={`text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded-full
                                              ${task.priority === 'high' ? 'bg-coral/10 text-coral'
                                                    : task.priority === 'low' ? 'bg-teal/10 text-teal'
                                                        : 'bg-steel/10 text-steel'}`}>
                                                {task.priority}
                                            </span>
                                        </button>
                                    ))}
                                </>
                            )}

                            {filteredNav.length === 0 && filteredActions.length === 0 && taskResults.length === 0 && (
                                <p className="text-sm text-muted text-center py-8">No results found</p>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="px-4 py-2 border-t border-border bg-cream-dark/50 flex items-center justify-between">
                            <span className="text-[10px] text-muted font-medium">
                                🔒 All data is local — never leaves your device
                            </span>
                            <div className="flex gap-2">
                                <span className="text-[10px] text-muted font-mono">↑↓ navigate</span>
                                <span className="text-[10px] text-muted font-mono">⌘K</span>
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
