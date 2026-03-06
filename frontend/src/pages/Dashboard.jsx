import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    LayoutDashboard, Clock, CheckCircle2, Flame,
    TrendingUp, CalendarDays, Plus, BookOpen,
} from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';
import TaskCard from '@/components/TaskCard';

const SUBJECT_COLORS = {
    Physics: '#44A194', Chemistry: '#EC8F8D', Math: '#537D96',
    Coding: '#6C5CE7', 'SAT Prep': '#FDCB6E', General: '#999',
};

/**
 * Dashboard Page — Bento grid layout
 * Matches PRD: SAT countdown, focus timer, tasks, habits, stats, deadlines, quick macros.
 */

// Mock data for widgets that don't have DB backing yet
const MOCK_STATS = { hours: 18.5, tasks: 24, sessions: 12, completion: 82 };
const MOCK_DEADLINES = [
    { label: 'Physics Test', days: 8, color: 'bg-coral' },
    { label: 'CS Project', days: 14, color: 'bg-steel' },
    { label: 'Math Final', days: 22, color: 'bg-teal' },
    { label: 'SAT 2025', days: 47, color: 'bg-teal' },
];
const MOCK_HABITS = [
    { name: 'Morning Reading', streak: 15, done: true },
    { name: 'Math Practice', streak: 8, done: false },
    { name: 'Code 1 hour', streak: 22, done: true },
    { name: 'Journal', streak: 5, done: false },
];

export default function Dashboard() {
    const [tasks, setTasks] = useState([]);
    const [quickInput, setQuickInput] = useState('');
    const [sessions, setSessions] = useState([]);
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

            // Load sessions for subject tracker
            const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const recentSessions = await db.focusSessions.toArray();
            setSessions(recentSessions.filter(s => new Date(s.startedAt) >= weekAgo));
        }
        load();
    }, []);

    const handleQuickCapture = async (e) => {
        e.preventDefault();
        if (!quickInput.trim()) return;
        const id = await db.tasks.add({
            title: quickInput.trim(),
            priority: 'medium',
            status: 'active',
            dueDate: null,
            subject: 'General',
            tags: [],
            createdAt: new Date().toISOString(),
        });
        setTasks((prev) => [
            { id, title: quickInput.trim(), priority: 'medium', status: 'active', tags: [] },
            ...prev,
        ]);
        setQuickInput('');
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 17) return 'Good afternoon';
        return 'Good evening';
    };

    return (
        <div className="min-h-screen p-4 md:p-8 lg:p-12 animate-fade-in">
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
            <form onSubmit={handleQuickCapture} className="mb-8 flex gap-3">
                <input
                    data-testid="quick-capture"
                    type="text"
                    value={quickInput}
                    onChange={(e) => setQuickInput(e.target.value)}
                    placeholder="Quick capture: type a task and press Enter…"
                    className="flex-1 h-12 px-4 rounded-btn bg-cream-light border border-border
                     focus:ring-2 focus:ring-teal/20 focus:border-teal
                     text-sm placeholder:text-muted/70 transition-all"
                />
                <button
                    type="submit"
                    data-testid="quick-capture-submit"
                    className="h-12 px-5 rounded-btn bg-teal text-white font-semibold
                     hover:bg-teal/90 active:scale-95 transition-all shadow-sm"
                >
                    <Plus size={18} />
                </button>
            </form>

            {/* Bento Grid */}
            <div className="grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 gap-4 md:gap-6">

                {/* SAT Countdown — Hero Card */}
                <div className="card p-6 md:p-8 col-span-full md:col-span-4 lg:col-span-6 row-span-2
                        border-2 border-teal/20"
                    style={{ background: 'linear-gradient(135deg, rgba(68,161,148,0.12) 0%, rgba(83,125,150,0.08) 100%)' }}>
                    <p className="text-sm font-semibold uppercase tracking-widest text-teal mb-2">
                        SAT 2025
                    </p>
                    <p className="text-6xl md:text-7xl font-extrabold font-tabular tracking-tight text-ink">
                        47
                    </p>
                    <p className="text-lg font-medium text-ink/70 mt-1">days remaining</p>
                    <div className="mt-6 flex gap-3">
                        <span className="px-3 py-1 rounded-full bg-teal/15 text-sm font-semibold text-teal">
                            Math: 72%
                        </span>
                        <span className="px-3 py-1 rounded-full bg-teal/15 text-sm font-semibold text-teal">
                            Verbal: 68%
                        </span>
                    </div>
                </div>

                {/* Today's Focus Widget */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3" data-testid="focus-widget">
                    <div className="flex items-center gap-2 mb-4">
                        <Clock size={16} className="text-teal" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Today's Focus
                        </h3>
                    </div>
                    {/* SVG Timer Ring */}
                    <div className="flex justify-center">
                        <svg width="120" height="120" viewBox="0 0 120 120" className="animate-timer-glow">
                            <circle cx="60" cy="60" r="52" fill="none" stroke="#EBE7DB" strokeWidth="8" />
                            <circle
                                cx="60" cy="60" r="52" fill="none"
                                stroke="#44A194" strokeWidth="8"
                                strokeLinecap="round"
                                strokeDasharray={`${2 * Math.PI * 52 * 0.65} ${2 * Math.PI * 52 * 0.35}`}
                                transform="rotate(-90 60 60)"
                            />
                            <text x="60" y="56" textAnchor="middle" className="text-2xl font-bold font-mono fill-ink">
                                32:14
                            </text>
                            <text x="60" y="74" textAnchor="middle" className="text-xs font-medium fill-muted">
                                remaining
                            </text>
                        </svg>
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
                            <p className="text-2xl font-bold font-tabular text-ink">{MOCK_STATS.hours}h</p>
                            <p className="text-xs text-muted font-medium">study time</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-ink">{MOCK_STATS.tasks}</p>
                            <p className="text-xs text-muted font-medium">tasks done</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-ink">{MOCK_STATS.sessions}</p>
                            <p className="text-xs text-muted font-medium">sessions</p>
                        </div>
                        <div>
                            <p className="text-2xl font-bold font-tabular text-teal">{MOCK_STATS.completion}%</p>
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
                                Today's Tasks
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
                            <p className="text-sm text-muted py-4 text-center">
                                No active tasks. Use Quick Capture above!
                            </p>
                        )}
                    </div>
                </div>

                {/* Habits Today */}
                <div className="card p-5 md:p-6 col-span-1 md:col-span-4 lg:col-span-3" data-testid="habits-widget">
                    <div className="flex items-center gap-2 mb-4">
                        <Flame size={16} className="text-coral" />
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Habits Today
                        </h3>
                    </div>
                    <div className="space-y-3">
                        {MOCK_HABITS.map((h) => (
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
                        ))}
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
                        {MOCK_DEADLINES.map((d) => (
                            <div key={d.label} className="flex items-center justify-between">
                                <span className="text-sm font-medium text-ink">{d.label}</span>
                                <span className={`text-xs font-bold font-tabular px-2 py-0.5 rounded-full
                  text-white ${d.color}`}>
                                    {d.days}d
                                </span>
                            </div>
                        ))}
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
