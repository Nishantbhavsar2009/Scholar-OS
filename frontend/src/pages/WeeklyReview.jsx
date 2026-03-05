import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Clock, BookOpen, TrendingUp, Target, Lightbulb, Play } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';
import { useNavigate } from 'react-router-dom';

/**
 * Weekly Review Page
 * Shows past 7 days: total study time, hours/subject, sessions count,
 * avg focus length, AI-free heuristic suggestions, and "Create next week plan" button.
 */

const SUBJECT_COLORS = {
    Physics: '#44A194', Chemistry: '#EC8F8D', Math: '#537D96',
    Coding: '#6C5CE7', 'SAT Prep': '#FDCB6E', General: '#999',
};

export default function WeeklyReview() {
    const [sessions, setSessions] = useState([]);
    const [subjects, setSubjects] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        async function load() {
            await seedMockDataIfEmpty();
            const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const all = await db.focusSessions
                .where('startedAt')
                .aboveOrEqual(weekAgo.toISOString())
                .toArray();
            setSessions(all);
            const subs = await db.subjects.toArray();
            setSubjects(subs);
        }
        load();
    }, []);

    const stats = useMemo(() => {
        const totalMinutes = sessions.reduce((s, sess) => s + (sess.duration || 0), 0);
        const totalSessions = sessions.length;
        const avgLength = totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0;

        // Group by subject
        const bySubject = {};
        sessions.forEach((s) => {
            const sub = s.subject || 'General';
            if (!bySubject[sub]) bySubject[sub] = { subject: sub, minutes: 0, sessions: 0 };
            bySubject[sub].minutes += s.duration || 0;
            bySubject[sub].sessions += 1;
        });
        const subjectData = Object.values(bySubject).sort((a, b) => b.minutes - a.minutes);

        return { totalMinutes, totalSessions, avgLength, subjectData };
    }, [sessions]);

    // Heuristic suggestions
    const suggestions = useMemo(() => {
        const tips = [];
        if (stats.totalMinutes === 0) {
            tips.push({ icon: '📚', text: 'No sessions this week yet. Start a focus session to begin tracking!' });
            return tips;
        }
        if (stats.avgLength < 20) {
            tips.push({ icon: '⏱️', text: `Average session is ${stats.avgLength}m — try 25m+ blocks for deeper focus.` });
        }
        if (stats.subjectData.length > 0) {
            const top = stats.subjectData[0];
            const bot = stats.subjectData[stats.subjectData.length - 1];
            if (stats.subjectData.length >= 2 && top.minutes > bot.minutes * 2) {
                tips.push({ icon: '⚖️', text: `${bot.subject} got only ${bot.minutes}m vs ${top.subject}'s ${top.minutes}m — consider balancing with two 45m blocks.` });
            }
        }
        if (stats.totalSessions < 5) {
            tips.push({ icon: '🎯', text: `Only ${stats.totalSessions} sessions this week. Aim for 7+ for consistent progress.` });
        }
        if (stats.totalMinutes > 0 && stats.totalMinutes < 300) {
            tips.push({ icon: '📈', text: `${Math.round(stats.totalMinutes / 60 * 10) / 10}h total — try to reach 5h+ next week.` });
        }
        if (tips.length === 0) {
            tips.push({ icon: '🌟', text: 'Great week! Keep up the momentum.' });
        }
        return tips;
    }, [stats]);

    const hours = Math.floor(stats.totalMinutes / 60);
    const mins = stats.totalMinutes % 60;

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Weekly Review</h1>
                    <p className="text-sm text-muted mt-1">Past 7 days performance</p>
                </div>
                <button onClick={() => navigate('/macros')}
                    className="h-10 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                     hover:bg-teal/90 active:scale-95 transition-all flex items-center gap-2">
                    <Play size={14} /> Plan Next Week
                </button>
            </div>

            {/* Stats Top Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="card p-4 text-center">
                    <Clock size={20} className="text-teal mx-auto mb-2" />
                    <p className="text-2xl font-bold font-tabular text-ink">{hours}h {mins}m</p>
                    <p className="text-xs text-muted font-medium">Total Study Time</p>
                </div>
                <div className="card p-4 text-center">
                    <BookOpen size={20} className="text-steel mx-auto mb-2" />
                    <p className="text-2xl font-bold font-tabular text-ink">{stats.totalSessions}</p>
                    <p className="text-xs text-muted font-medium">Sessions</p>
                </div>
                <div className="card p-4 text-center">
                    <TrendingUp size={20} className="text-coral mx-auto mb-2" />
                    <p className="text-2xl font-bold font-tabular text-ink">{stats.avgLength}m</p>
                    <p className="text-xs text-muted font-medium">Avg Focus</p>
                </div>
                <div className="card p-4 text-center">
                    <Target size={20} className="text-teal mx-auto mb-2" />
                    <p className="text-2xl font-bold font-tabular text-ink">{stats.subjectData.length}</p>
                    <p className="text-xs text-muted font-medium">Subjects</p>
                </div>
            </div>

            {/* Hours Per Subject Chart */}
            <div className="card p-5 mb-6">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">Hours by Subject</h2>
                {stats.subjectData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={stats.subjectData} layout="vertical" margin={{ left: 60 }}>
                            <XAxis type="number" tickFormatter={(v) => `${Math.round(v / 60 * 10) / 10}h`}
                                tick={{ fontSize: 11 }} />
                            <YAxis type="category" dataKey="subject" tick={{ fontSize: 12 }} width={80} />
                            <Tooltip formatter={(v) => [`${v}m`, 'Minutes']} />
                            <Bar dataKey="minutes" radius={[0, 6, 6, 0]} barSize={24}>
                                {stats.subjectData.map((entry) => (
                                    <Cell key={entry.subject} fill={SUBJECT_COLORS[entry.subject] || '#999'} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                ) : (
                    <p className="text-sm text-muted text-center py-8">No sessions recorded this week</p>
                )}
            </div>

            {/* Subject Breakdown */}
            <div className="card p-5 mb-6">
                <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">Subject Breakdown</h2>
                <div className="space-y-3">
                    {stats.subjectData.map((s) => (
                        <div key={s.subject} className="flex items-center gap-3">
                            <div className="w-3 h-3 rounded-full flex-shrink-0"
                                style={{ backgroundColor: SUBJECT_COLORS[s.subject] || '#999' }} />
                            <span className="text-sm font-medium text-ink w-24">{s.subject}</span>
                            <div className="flex-1 h-2 rounded-full bg-cream-dark overflow-hidden">
                                <div className="h-full rounded-full transition-all"
                                    style={{
                                        width: `${Math.min(100, (s.minutes / Math.max(1, stats.totalMinutes)) * 100)}%`,
                                        backgroundColor: SUBJECT_COLORS[s.subject] || '#999',
                                    }} />
                            </div>
                            <span className="text-xs font-mono text-muted w-14 text-right">{s.minutes}m</span>
                            <span className="text-xs text-muted w-12 text-right">{s.sessions} sess</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Suggestions */}
            <div className="card p-5 mb-6">
                <div className="flex items-center gap-2 mb-4">
                    <Lightbulb size={16} className="text-coral" />
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted">Suggestions</h2>
                </div>
                <div className="space-y-3">
                    {suggestions.map((s, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-cream-dark/30">
                            <span className="text-lg">{s.icon}</span>
                            <p className="text-sm text-ink">{s.text}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Recent Sessions List */}
            {sessions.length > 0 && (
                <div className="card p-5">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-sm font-semibold uppercase tracking-widest text-muted">Recent Sessions</h2>
                        <button onClick={() => navigate('/study-history')}
                            className="text-xs text-teal font-semibold hover:underline">
                            View All →
                        </button>
                    </div>
                    <div className="space-y-2">
                        {sessions.slice(0, 5).map((s) => (
                            <div key={s.id} className="flex items-center justify-between p-2 rounded-lg hover:bg-cream-dark/30 transition-colors">
                                <div className="flex items-center gap-3">
                                    <div className="w-2.5 h-2.5 rounded-full"
                                        style={{ backgroundColor: SUBJECT_COLORS[s.subject] || '#999' }} />
                                    <div>
                                        <p className="text-sm font-medium text-ink">{s.subject}</p>
                                        <p className="text-[10px] text-muted">
                                            {new Date(s.startedAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </p>
                                    </div>
                                </div>
                                <span className="text-sm font-bold font-mono text-teal">{s.duration}m</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
