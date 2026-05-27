import { NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard, ListTodo, Columns3, Calendar, GanttChart,
    Grid2X2, Timer, Sparkles, GraduationCap, Wand2, BarChart3,
    Settings, Search, Wifi, WifiOff, BookOpen, History,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { checkBridgeHealth, runMacro } from '@/lib/bridge';
import { db } from '@/lib/db';
import { toast } from 'sonner';

const NAV_GROUPS = [
    {
        label: 'Workspace',
        items: [
            { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
            { to: '/tasks', icon: ListTodo, label: 'Tasks' },
            { to: '/kanban', icon: Columns3, label: 'Kanban' },
        ],
    },
    {
        label: 'Planning',
        items: [
            { to: '/calendar', icon: Calendar, label: 'Calendar' },
            { to: '/timeline', icon: GanttChart, label: 'Timeline' },
            { to: '/eisenhower', icon: Grid2X2, label: 'Matrix' },
        ],
    },
    {
        label: 'Study',
        items: [
            { to: '/pomodoro', icon: Timer, label: 'Focus' },
            { to: '/habits', icon: Sparkles, label: 'Habits' },
            { to: '/exams', icon: GraduationCap, label: 'Exams' },
        ],
    },
    {
        label: 'Review',
        items: [
            { to: '/weekly-review', icon: BookOpen, label: 'Weekly Review' },
            { to: '/study-history', icon: History, label: 'Study History' },
        ],
    },
    {
        label: 'Tools',
        items: [
            { to: '/macros', icon: Wand2, label: 'Macros' },
            { to: '/stats', icon: BarChart3, label: 'Analytics' },
            { to: '/settings', icon: Settings, label: 'Settings' },
        ],
    },
];

const MOBILE_TABS = [
    { to: '/', icon: LayoutDashboard, label: 'Home' },
    { to: '/tasks', icon: ListTodo, label: 'Tasks' },
    { to: '/pomodoro', icon: Timer, label: 'Focus' },
    { to: '/stats', icon: BarChart3, label: 'Stats' },
    { to: '/settings', icon: Settings, label: 'More' },
];

export default function Layout({ children }) {
    const location = useLocation();
    const [bridgeStatus, setBridgeStatus] = useState(null);
    const [queueCount, setQueueCount] = useState(0);
    const [isSyncing, setIsSyncing] = useState(false);

    useEffect(() => {
        checkBridgeHealth().then(setBridgeStatus).catch(() => setBridgeStatus(null));
        db.macroQueue.count().then(setQueueCount).catch(() => setQueueCount(0));

        const interval = setInterval(() => {
            checkBridgeHealth().then(setBridgeStatus).catch(() => setBridgeStatus(null));
            db.macroQueue.count().then(setQueueCount).catch(() => setQueueCount(0));
        }, 30000);
        return () => clearInterval(interval);
    }, []);

    async function handleSyncQueue() {
        if (!bridgeStatus || bridgeStatus.status !== 'ok') {
            toast.error('Cannot sync: Bridge is offline');
            return;
        }
        setIsSyncing(true);
        try {
            const queue = await db.macroQueue.toArray();
            let success = 0;
            for (const item of queue) {
                try {
                    await runMacro({ macroId: item.macroId, params: item.params, preview: false });
                    await db.macroQueue.delete(item.id);
                    success++;
                } catch (e) {
                    console.error('Queue item failed:', e);
                }
            }
            db.macroQueue.count().then(setQueueCount);
            if (success > 0) toast.success(`Synced ${success} actions to bridge`);
        } catch (err) {
            toast.error('Sync error: ' + err.message);
        } finally {
            setIsSyncing(false);
        }
    }

    const pageTitle = NAV_GROUPS
        .flatMap((g) => g.items)
        .find((i) => i.to === location.pathname)?.label || 'Scholar OS';

    return (
        <div className="min-h-screen bg-cream">
            {/* ─── Desktop Sidebar ─── */}
            <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-sidebar flex-col
                        bg-cream-light border-r border-border z-40">
                {/* Logo */}
                <div className="px-6 py-5 border-b border-border">
                    <h1 className="text-lg font-extrabold tracking-tight text-ink">
                        Scholar <span className="text-teal">OS</span>
                    </h1>
                    <p className="text-[10px] font-medium text-muted uppercase tracking-widest mt-0.5">
                        Student Productivity
                    </p>
                </div>

                {/* Navigation Groups */}
                <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
                    {NAV_GROUPS.map((group) => (
                        <div key={group.label}>
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted px-3 mb-2">
                                {group.label}
                            </p>
                            <div className="space-y-0.5">
                                {group.items.map((item) => (
                                    <NavLink
                                        key={item.to}
                                        to={item.to}
                                        data-testid={`nav-${item.label.toLowerCase()}`}
                                        className={({ isActive }) =>
                                            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                       transition-all duration-150
                       ${isActive
                                                ? 'bg-teal/10 text-teal'
                                                : 'text-ink/70 hover:bg-cream-dark hover:text-ink'
                                            }`
                                        }
                                    >
                                        <item.icon size={18} />
                                        <span>{item.label}</span>
                                    </NavLink>
                                ))}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* Bridge Status & Offline Queue */}
                <div className="px-4 py-3 border-t border-border bg-cream/50 relative">
                    <div className="flex items-center gap-2 mb-2">
                        <div className={`w-2 h-2 rounded-full ${bridgeStatus?.status === 'ok' ? 'bg-teal animate-pulse-dot' : 'bg-coral'
                            }`} />
                        <span className="text-[11px] font-medium text-muted truncate">
                            {bridgeStatus?.status === 'ok' ? 'Bridge connected' : 'Bridge offline'}
                        </span>
                        {bridgeStatus?.status === 'ok'
                            ? <Wifi size={12} className="text-teal ml-auto flex-shrink-0" />
                            : <WifiOff size={12} className="text-coral ml-auto flex-shrink-0" />
                        }
                    </div>
                    {queueCount > 0 && (
                        <div className="flex items-center justify-between bg-coral/10 rounded-lg p-2 mt-2 border border-coral/20">
                            <div>
                                <p className="text-[10px] font-bold text-coral uppercase tracking-widest">{queueCount} pending</p>
                                <p className="text-[9px] text-coral/70 leading-tight">Offline actions queued</p>
                            </div>
                            <button
                                onClick={handleSyncQueue}
                                disabled={isSyncing || bridgeStatus?.status !== 'ok'}
                                className="h-6 px-2 rounded bg-coral text-white text-[10px] font-bold flex-shrink-0 disabled:opacity-50"
                            >
                                {isSyncing ? 'Syncing...' : 'Sync Now'}
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* ─── Mobile Header ─── */}
            <header className="md:hidden fixed top-0 left-0 right-0 z-40
                         glass-nav border-b border-border px-4 h-14
                         flex items-center justify-between">
                <h2 className="text-base font-bold text-ink">{pageTitle}</h2>
                <button
                    className="w-9 h-9 rounded-lg flex items-center justify-center
                     hover:bg-cream-dark transition-colors"
                    aria-label="Search"
                    onClick={() => {
                        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', metaKey: true }));
                    }}
                >
                    <Search size={18} className="text-muted" />
                </button>
            </header>

            {/* ─── Main Content ─── */}
            <main className="md:ml-sidebar pt-14 md:pt-0 pb-20 md:pb-0 min-h-screen">
                <div className="page-enter">
                    {children}
                </div>
            </main>

            {/* ─── Mobile Bottom Nav ─── */}
            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40
                      glass-nav border-t border-border h-16
                      flex items-center justify-around px-2">
                {MOBILE_TABS.map((tab) => (
                    <NavLink
                        key={tab.to}
                        to={tab.to}
                        data-testid={`mobile-nav-${tab.label.toLowerCase()}`}
                        className={({ isActive }) =>
                            `flex flex-col items-center gap-0.5 py-1 px-3 rounded-lg
               transition-colors min-w-[56px]
               ${isActive ? 'text-teal' : 'text-muted'}`
                        }
                    >
                        <tab.icon size={20} />
                        <span className="text-[10px] font-semibold">{tab.label}</span>
                    </NavLink>
                ))}
            </nav>
        </div>
    );
}
