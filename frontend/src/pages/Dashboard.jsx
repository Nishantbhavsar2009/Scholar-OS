import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, Clock, CheckCircle2, Flame,
    TrendingUp, CalendarDays, Plus, BookOpen,
} from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';
import TaskCard from '@/components/TaskCard';
import QuickCaptureVoice from '@/components/QuickCaptureVoice';
import SmartCapturePreview from '@/components/SmartCapturePreview';
import NewTaskModal from '@/components/NewTaskModal';
import { parseSmartTaskInput } from '@/lib/smartParser';
import { differenceInDays, isSameDay } from 'date-fns';
import { toast } from 'sonner';
import { createReminder, checkBridgeHealth } from '@/lib/bridge';

const SUBJECT_COLORS = {
    Physics: '#44A194', Chemistry: '#EC8F8D', Math: '#537D96',
    Coding: '#6C5CE7', 'SAT Prep': '#FDCB6E', General: '#999',
};

export default function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [quickInput, setQuickInput] = useState('');
    const [sessions, setSessions] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [inlineParsed, setInlineParsed] = useState([]);
    const [inlineSaving, setInlineSaving] = useState(false);

    // Dynamic Dashboard State
    const [stats, setStats] = useState({ hours: 0, tasks: 0, sessions: 0, completion: 0 });
    const [deadlines, setDeadlines] = useState([]);
    const [habits, setHabits] = useState([]);
    const [statsLoaded, setStatsLoaded] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        async function load() {
            await seedMockDataIfEmpty();
            const allTasks = await db.tasks
                .where('status')
                .equals('active')
                .limit(4)
                .toArray();
            setTasks(allTasks);

            // Timeframes
            const now = new Date();
            const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

            // 1. Sessions & Stats
            const recentSessions = await db.focusSessions.toArray();
            const weeklySessions = recentSessions.filter(s => new Date(s.startedAt) >= weekAgo);
            setSessions(weeklySessions);

            const totalMins = weeklySessions.reduce((acc, s) => acc + (s.duration || 0), 0);
            const hours = Math.round((totalMins / 60) * 10) / 10;

            // 2. Tasks completion stat
            const allTasksEver = await db.tasks.toArray();
            const weeklyTasks = allTasksEver.filter(t => new Date(t.createdAt) >= weekAgo || (t.updatedAt && new Date(t.updatedAt) >= weekAgo));
            const doneTasks = weeklyTasks.filter(t => t.status === 'done').length;
            const completionPct = weeklyTasks.length > 0 ? Math.round((doneTasks / weeklyTasks.length) * 100) : 0;

            setStats({ hours, tasks: doneTasks, sessions: weeklySessions.length, completion: completionPct });

            // 3. Deadlines (Upcoming Exams + Due Tasks)
            const exams = await db.exams.toArray();
            const dueTasks = allTasksEver.filter(t => t.status === 'active' && t.dueDate);

            const combinedDeadlines = [
                ...exams.map(e => ({ label: e.name, date: new Date(e.date), type: 'exam' })),
                ...dueTasks.map(t => ({ label: t.title, date: new Date(t.dueDate), type: 'task' }))
            ].filter(d => d.date >= now)
                .sort((a, b) => a.date - b.date)
                .slice(0, 4)
                .map(d => ({
                    label: d.label,
                    days: differenceInDays(d.date, now),
                    color: d.type === 'exam' ? 'bg-teal' : 'bg-steel'
                }));

            setDeadlines(combinedDeadlines);

            // 4. Habits Today
            const allHabits = await db.habits.toArray();
            const entries = await db.habitEntries.where('date').equals(now.toISOString().split('T')[0]).toArray();

            const habitsToday = allHabits.slice(0, 4).map(h => {
                const entry = entries.find(e => e.habitId === h.id);
                return {
                    name: h.name,
                    streak: h.streak || 0,
                    done: entry ? entry.completed : false
                };
            });
            setHabits(habitsToday);

            setStatsLoaded(true);
        }
        load();
    }, []);

    /** Reload dashboard data without full page reload (preserves dark mode) */
    async function reloadDashboard() {
        const allTasks = await db.tasks
            .where('status')
            .equals('active')
            .limit(4)
            .toArray();
        setTasks(allTasks);
    }

    /** Sync a task to Apple Reminders via bridge (best-effort) */
    async function syncToReminders(title, dueDate) {
        try {
            const health = await checkBridgeHealth();
            if (health.status === 'ok') {
                await createReminder({ title, dueDate, list: 'Scholar OS', preview: false });
            }
        } catch (err) {
            console.warn('[Dashboard] Reminder sync failed:', err.message);
        }
    }

    const handleQuickCapture = async (e) => {
        e.preventDefault();
        if (!quickInput.trim()) return;

        const { tasks: parsed } = parseSmartTaskInput(quickInput);

        // Simple single task with no date → create immediately
        if (parsed.length === 1 && !parsed[0].dueDate && !parsed[0].subject) {
            const taskTitle = parsed[0].title || quickInput.trim();
            const id = await db.tasks.add({
                title: taskTitle,
                priority: parsed[0].priority || 'medium',
                status: 'active',
                dueDate: null,
                subject: 'General',
                tags: parsed[0].tags || [],
                createdAt: new Date().toISOString(),
            });
            setTasks((prev) => [
                { id, title: taskTitle, priority: parsed[0].priority || 'medium', status: 'active', tags: parsed[0].tags || [] },
                ...prev,
            ]);
            setQuickInput('');
            // Sync to Apple Reminders
            syncToReminders(taskTitle, null);
            toast.success('Task created');
            return;
        }

        // Complex input → show inline preview
        setInlineParsed(parsed);
    };

    async function saveInlineParsed() {
        setInlineSaving(true);
        try {
            let count = 0;
            for (const t of inlineParsed) {
                if (!t.title?.trim()) continue;
                await db.tasks.add({
                    title: t.title.trim(),
                    priority: t.priority || 'medium',
                    status: 'active',
                    dueDate: t.dueDate || null,
                    subject: t.subject || 'General',
                    category: 'General',
                    tags: t.tags || [],
                    createdAt: new Date().toISOString(),
                });
                // Sync each to Apple Reminders
                syncToReminders(t.title.trim(), t.dueDate || null);
                count++;
            }
            toast.success(`Created ${count} task${count !== 1 ? 's' : ''}`);
            setInlineParsed([]);
            setQuickInput('');
            await reloadDashboard();
        } catch (err) {
            toast.error('Failed: ' + err.message);
        } finally {
            setInlineSaving(false);
        }
    }

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    };

    return (
        <div className="min-h-screen p-4 md:p-8 lg:p-12 animate-fade-in">
            {/* New Task Modal */}
            <NewTaskModal open={showModal} onClose={() => setShowModal(false)} onCreated={reloadDashboard} />

            {/* Header */}
            <div className="mb-8">
                <p className="text-sm font-semibold text-muted uppercase tracking-widest mb-1">
                    Scholar OS
                </p>
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-ink">
                    {getGreeting()}, Nishant 👋
                </h1>
            </div>

            {/* Quick Capture */}
            <div className="mb-8">
                <form onSubmit={handleQuickCapture} className="flex gap-3 mb-3">
                    <input
                        data-testid="quick-capture"
                        type="text"
                        value={quickInput}
                        onChange={(e) => setQuickInput(e.target.value)}
                        placeholder="Type naturally: 'learn english ch-1 on tuesday' and press Enter…"
                        className="flex-1 h-12 px-4 rounded-btn bg-cream-light border border-border
                         focus:ring-2 focus:ring-teal/20 focus:border-teal
                         text-sm placeholder:text-muted/70 transition-all"
                    />
                    <button
                        type="submit"
                        data-testid="quick-capture-submit"
                        className="h-12 px-5 rounded-btn bg-teal text-white font-semibold
                         hover:bg-teal/90 active:scale-95 transition-all shadow-sm"
                        title="Quick add"
                    >
                        <Plus size={18} />
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="h-12 px-3 rounded-btn bg-cream-dark text-ink font-semibold
                         hover:bg-cream-dark/80 active:scale-95 transition-all text-xs"
                        title="Open full task form"
                    >
                        Full Form
                    </button>
                </form>

                {/* Inline parsed preview */}
                {inlineParsed.length > 0 && (
                    <div className="mb-3">
                        <SmartCapturePreview
                            tasks={inlineParsed}
                            onUpdate={(i, f, v) => { const next = [...inlineParsed]; next[i] = { ...next[i], [f]: v }; setInlineParsed(next); }}
                            onRemove={(i) => setInlineParsed(prev => prev.filter((_, j) => j !== i))}
                            onSaveAll={saveInlineParsed}
                            onDiscard={() => { setInlineParsed([]); setQuickInput(''); }}
                            saving={inlineSaving}
                        />
                    </div>
                )}

                <QuickCaptureVoice onTasksCreated={() => window.location.reload()} />
            </div>

            {/* Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 gap-4 md:gap-6">

                {/* Next Milestone — Hero Card */}
                <div className="card p-6 md:p-8 col-span-full md:col-span-4 lg:col-span-6 row-span-2
                        border-2 border-teal/20"
                    style={{ background: 'linear-gradient(135deg, rgba(68,161,148,0.12) 0%, rgba(83,125,150,0.08) 100%)' }}>
                    {deadlines.length > 0 ? (
                        <>
                            <p className="text-sm font-semibold uppercase tracking-widest text-teal mb-2">
                                NEXT MILESTONE
                            </p>
                            <p className="text-6xl md:text-7xl font-extrabold font-tabular tracking-tight text-ink mt-2">
                                {deadlines[0].days}
                            </p>
                            <p className="text-lg font-medium text-ink/70 mt-1">days until {deadlines[0].label}</p>
                        </>
                    ) : (
                        <div className="flex flex-col h-full justify-center">
                            <p className="text-sm font-semibold uppercase tracking-widest text-teal mb-2">
                                NEXT MILESTONE
                            </p>
                            <p className="text-xl font-bold text-ink mt-2">No upcoming deadlines.</p>
                            <p className="text-sm text-muted">Add exams or tasks with due dates to track them here!</p>
                        </div>
                    )}
                </div>

                {/* Today's Focus Widget */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3 cursor-pointer hover:shadow-md transition-shadow"
                    data-testid="focus-widget" onClick={() => navigate('/pomodoro')}>
                    <div className="flex items-center gap-2 mb-4">
                        <Clock size={16} className="text-teal" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Focus Timer
                        </h3>
                    </div>
                    {/* SVG Timer Ring Placeholder */}
                    <div className="flex justify-center flex-col items-center py-2">
                        <div className="w-24 h-24 rounded-full border-8 border-teal/20 border-t-teal flex items-center justify-center mb-2">
                            <Clock size={24} className="text-teal" />
                        </div>
                        <p className="text-sm font-semibold text-ink">Start Session</p>
                    </div>
                </div>

                {/* This Week Stats */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3" data-testid="stats-widget">
                    <div className="flex items-center gap-2 mb-4">
                        <TrendingUp size={16} className="text-steel" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            This Week
                        </h3>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-2xl font-bold font-tabular text-ink">{stats.hours}h</p>
                            <p className="text-xs text-muted font-medium">study time</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-ink">{stats.tasks}</p>
                            <p className="text-xs text-muted font-medium">tasks done</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-ink">{stats.sessions}</p>
                            <p className="text-xs text-muted font-medium">sessions</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-teal">{stats.completion}%</p>
                            <p className="text-xs text-muted font-medium">completion</p>
                        </div>
                    </div>
                </div>

                {/* Today's Tasks */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-6" data-testid="tasks-widget">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 size={16} className="text-teal" />
                            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                                Active Tasks
                            </h3>
                        </div>
                        <span className="text-xs font-semibold text-muted bg-cream-dark px-2 py-0.5 rounded-full">
                            {tasks.length}
                        </span>
                    </div>
                    <div className="space-y-2">
                        {tasks.map((task) => (
                            <TaskCard
                                key={task.id}
                                id={String(task.id)}
                                title={task.title}
                                priority={task.priority}
                                tags={task.tags || []}
                                due={task.dueDate}
                                status={task.status}
                                onToggleComplete={async (id) => {
                                    await db.tasks.update(Number(id), { status: 'done' });
                                    setTasks((prev) => prev.filter((t) => String(t.id) !== id));
                                }}
                            />
                        ))}
                        {tasks.length === 0 && (
                            <p className="text-sm text-muted py-8 text-center bg-cream-dark/30 rounded-xl border border-dashed border-border">
                                No active tasks. Use Quick Capture above to add one!
                            </p>
                        )}
                    </div>
                </div>

                {/* Habits Today */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3 cursor-pointer hover:shadow-md transition-shadow"
                    data-testid="habits-widget" onClick={() => navigate('/habits')}>
                    <div className="flex items-center gap-2 mb-4">
                        <Flame size={16} className="text-coral" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Habits Today
                        </h3>
                    </div>
                    <div className="space-y-3">
                        {habits.length > 0 ? habits.map((h) => (
                            <div key={h.name} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div className={`w-4 h-4 rounded border-2 flex items-center justify-center
                    ${h.done ? 'bg-teal border-teal' : 'border-border'}`}>
                                        {h.done && <CheckCircle2 size={10} className="text-white" />}
                                    </div>
                                    <span className="text-sm font-medium text-ink">{h.name}</span>
                                </div>
                                <span className="text-xs font-semibold text-coral flex items-center gap-1">
                                    <Flame size={12} /> {h.streak}
                                </span>
                            </div>
                        )) : (
                            <p className="text-xs text-muted text-center py-4">No habits set up yet.</p>
                        )}
                    </div>
                </div>

                {/* Upcoming Deadlines */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3" data-testid="deadlines-widget">
                    <div className="flex items-center gap-2 mb-4">
                        <CalendarDays size={16} className="text-steel" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Deadlines
                        </h3>
                    </div>
                    <div className="space-y-3">
                        {deadlines.length > 0 ? deadlines.map((d, i) => (
                            <div key={i} className="flex items-center justify-between">
                                <span className="text-sm font-medium text-ink truncate pr-2">{d.label}</span>
                                <span className={`flex-shrink-0 text-xs font-bold font-tabular px-2 py-0.5 rounded-full
                  text-white ${d.color}`}>
                                    {d.days}d
                                </span>
                            </div>
                        )) : (
                            <p className="text-xs text-muted text-center py-4">No upcoming deadlines.</p>
                        )}
                    </div>
                </div>

                {/* Subject Tracker Widget */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3" data-testid="subject-tracker-widget">
                    <div className="flex items-center gap-2 mb-4">
                        <BookOpen size={16} className="text-teal" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Subject Tracker
                        </h3>
                    </div>
                    {(() => {
                        const bySubject = {};
                        sessions.forEach((s) => {
                            const sub = s.subject || 'General';
                            bySubject[sub] = (bySubject[sub] || 0) + (s.duration || 0);
                        });
                        const entries = Object.entries(bySubject).sort((a, b) => b[1] - a[1]).slice(0, 5);
                        const maxMin = Math.max(1, ...entries.map(([, m]) => m));
                        return entries.length > 0 ? (
                            <div className="space-y-3">
                                {entries.map(([sub, mins]) => (
                                    <div key={sub}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="font-medium text-ink">{sub}</span>
                                            <span className="font-mono text-muted">{mins}m</span>
                                        </div>
                                        <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
                                            <div className="h-full rounded-full transition-all"
                                                style={{ width: `${(mins / maxMin) * 100}%`, backgroundColor: SUBJECT_COLORS[sub] || '#999' }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted text-center py-4">Complete a focus session to track</p>
                        );
                    })()}
                </div>

                {/* Weekly Review Teaser */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3 flex flex-col justify-between
                              cursor-pointer hover:shadow-md transition-shadow"
                    data-testid="weekly-review-teaser"
                    onClick={() => navigate('/weekly-review')}>
                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <TrendingUp size={16} className="text-coral" />
                            <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                                Weekly Review
                            </h3>
                        </div>
                        <p className="text-2xl font-bold text-ink">
                            {Math.round(sessions.reduce((s, sess) => s + (sess.duration || 0), 0) / 60 * 10) / 10}h
                        </p>
                        <p className="text-xs text-muted mt-1">{sessions.length} sessions this week</p>
                    </div>
                    <p className="text-xs text-teal font-semibold mt-4">View full review →</p>
                </div>
            </div>

            {/* Mobile FAB */}
            <button
                data-testid="fab"
                className="fixed bottom-20 right-4 h-14 w-14 rounded-full bg-teal text-white
                   shadow-lg flex items-center justify-center md:hidden z-50
                   hover:bg-teal/90 active:scale-95 transition-all"
                aria-label="Quick capture"
                onClick={() => document.querySelector('[data-testid="quick-capture"]')?.focus()}
            >
                <Plus size={24} />
            </button>
        </div>
    );
}
