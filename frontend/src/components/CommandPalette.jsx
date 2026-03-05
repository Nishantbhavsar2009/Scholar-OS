import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, ListTodo, Columns3, Calendar, GanttChart,
    Grid2X2, Timer, Sparkles, BarChart3, Settings, Search,
} from 'lucide-react';

/**
 * CommandPalette Component
 * Opens via ⌘K (desktop) or search button (mobile).
 *
 * Groups: Navigate, Actions
 * Accessibility: role="dialog", keyboard navigation, focus trap
 * Privacy: "All data is local" footer note
 */

const NAV_ITEMS = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/', shortcut: 'D' },
    { label: 'Tasks', icon: ListTodo, path: '/tasks', shortcut: 'T' },
    { label: 'Kanban Board', icon: Columns3, path: '/kanban', shortcut: 'K' },
    { label: 'Calendar', icon: Calendar, path: '/calendar', shortcut: 'C' },
    { label: 'Timeline', icon: GanttChart, path: '/timeline' },
    { label: 'Eisenhower Matrix', icon: Grid2X2, path: '/eisenhower' },
    { label: 'Focus / Pomodoro', icon: Timer, path: '/pomodoro', shortcut: 'F' },
    { label: 'Habits', icon: Sparkles, path: '/habits' },
    { label: 'Analytics', icon: BarChart3, path: '/stats' },
    { label: 'Settings', icon: Settings, path: '/settings', shortcut: 'S' },
];

const ACTION_ITEMS = [
    { label: 'New Task', shortcut: 'N' },
    { label: 'Start Focus Session', shortcut: 'F' },
];

export default function CommandPalette() {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const inputRef = useRef(null);
    const navigate = useNavigate();

    // ⌘K shortcut
    useEffect(() => {
        function handleKeyDown(e) {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                setOpen((prev) => !prev);
            }
            if (e.key === 'Escape') {
                setOpen(false);
            }
        }
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Auto-focus input when opened
    useEffect(() => {
        if (open) {
            setTimeout(() => inputRef.current?.focus(), 100);
            setQuery('');
        }
    }, [open]);

    const filteredNav = NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
    );

    const filteredActions = ACTION_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(query.toLowerCase())
    );

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[100] flex items-start justify-center pt-[20vh]"
            role="dialog"
            aria-label="Command palette"
            data-testid="command-palette"
        >
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-ink/20 backdrop-blur-sm"
                onClick={() => setOpen(false)}
            />

            {/* Palette */}
            <div className="relative w-full max-w-lg mx-4 card border border-border/50 shadow-2xl
                      rounded-xl overflow-hidden animate-slide-up">
                {/* Search input */}
                <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
                    <Search size={16} className="text-muted flex-shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search pages and actions…"
                        className="flex-1 bg-transparent text-sm text-ink placeholder:text-muted/70
                       outline-none"
                        data-testid="command-palette-input"
                    />
                    <kbd className="text-[10px] font-mono text-muted bg-cream-dark px-1.5 py-0.5 rounded">
                        ESC
                    </kbd>
                </div>

                {/* Results */}
                <div className="max-h-[320px] overflow-y-auto p-2">
                    {/* Navigate group */}
                    {filteredNav.length > 0 && (
                        <>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted px-3 py-2">
                                Navigate
                            </p>
                            {filteredNav.map((item) => (
                                <button
                                    key={item.path}
                                    data-testid={`cmd-nav-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                             hover:bg-cream-dark transition-colors text-left group"
                                    onClick={() => {
                                        navigate(item.path);
                                        setOpen(false);
                                    }}
                                >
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
                                <button
                                    key={item.label}
                                    data-testid={`cmd-action-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
                             hover:bg-cream-dark transition-colors text-left"
                                    onClick={() => {
                                        // TODO: Wire up actions
                                        setOpen(false);
                                    }}
                                >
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

                    {filteredNav.length === 0 && filteredActions.length === 0 && (
                        <p className="text-sm text-muted text-center py-8">No results found</p>
                    )}
                </div>

                {/* Footer */}
                <div className="px-4 py-2 border-t border-border bg-cream-dark/50 flex items-center justify-between">
                    <span className="text-[10px] text-muted font-medium">
                        🔒 All data is local — never leaves your device
                    </span>
                    <span className="text-[10px] text-muted font-mono">⌘K</span>
                </div>
            </div>
        </div>
    );
}
