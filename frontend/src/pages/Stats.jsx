import { useState, useEffect } from 'react';
import { TrendingUp, Clock, Flame, Target } from 'lucide-react';
import { db } from '@/lib/db';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const SUBJECT_COLORS = {
    Math: '#44A194',
    CS: '#537D96',
    Physics: '#EC8F8D',
    English: '#44A194',
    'SAT Prep': '#537D96',
    General: '#64748B',
};

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Generate mock weekly data
const MOCK_DAILY = WEEKDAYS.map((day, i) => ({
    name: day,
    hours: +(Math.random() * 4 + 1).toFixed(1),
    sessions: Math.floor(Math.random() * 5 + 1),
}));

const MOCK_SUBJECTS = [
    { name: 'Math', hours: 8.5, pct: 35 },
    { name: 'CS', hours: 5.2, pct: 22 },
    { name: 'Physics', hours: 4.1, pct: 17 },
    { name: 'SAT Prep', hours: 3.8, pct: 16 },
    { name: 'English', hours: 2.4, pct: 10 },
];

// Generate heatmap data (12 weeks × 7 days)
function generateHeatmap() {
    return Array.from({ length: 84 }, () => Math.floor(Math.random() * 5));
}

export default function Stats() {
    const [sessions, setSessions] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [heatmap] = useState(generateHeatmap);

    useEffect(() => {
        db.focusSessions.toArray().then(setSessions);
        db.tasks.toArray().then(setTasks);
    }, []);

    const totalHours = MOCK_DAILY.reduce((s, d) => s + d.hours, 0).toFixed(1);
    const totalSessions = sessions.length || MOCK_DAILY.reduce((s, d) => s + d.sessions, 0);
    const tasksDone = tasks.filter((t) => t.status === 'done').length;
    const longestStreak = 22; // mock

    const heatmapColors = ['#EBE7DB', '#c6e8e1', '#8dd3c7', '#44A194', '#2d7068'];

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink mb-8">Analytics</h1>

            {/* Stats Top Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                {[
                    { label: 'Study Hours', value: `${totalHours}h`, icon: Clock, color: 'text-teal' },
                    { label: 'Sessions', value: totalSessions, icon: Target, color: 'text-steel' },
                    { label: 'Tasks Done', value: tasksDone, icon: TrendingUp, color: 'text-teal' },
                    { label: 'Best Streak', value: `${longestStreak}d`, icon: Flame, color: 'text-coral' },
                ].map((stat) => (
                    <div key={stat.label} className="card p-5 text-center">
                        <stat.icon size={20} className={`mx-auto mb-2 ${stat.color}`} />
                        <p className="text-3xl font-extrabold font-tabular text-ink">{stat.value}</p>
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mt-1">{stat.label}</p>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Daily Study Chart */}
                <div className="card p-5">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                        Daily Study Hours
                    </h3>
                    <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={MOCK_DAILY}>
                                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 10, fill: '#64748B' }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    contentStyle={{ background: '#F9F7F2', border: '1px solid rgba(83,125,150,0.2)', borderRadius: '8px', fontSize: '12px' }}
                                />
                                <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                                    {MOCK_DAILY.map((_, i) => (
                                        <Cell key={i} fill={i === new Date().getDay() - 1 ? '#44A194' : '#c6e8e1'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Subject Breakdown */}
                <div className="card p-5">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                        Subject Breakdown
                    </h3>
                    <div className="space-y-3">
                        {MOCK_SUBJECTS.map((s) => (
                            <div key={s.name}>
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm font-medium text-ink">{s.name}</span>
                                    <span className="text-xs font-bold font-tabular text-muted">{s.hours}h · {s.pct}%</span>
                                </div>
                                <div className="w-full h-2.5 bg-cream-dark rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all duration-700"
                                        style={{ width: `${s.pct}%`, background: SUBJECT_COLORS[s.name] || '#64748B' }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Activity Heatmap */}
            <div className="card p-5 mt-6">
                <h3 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                    Activity (Last 12 Weeks)
                </h3>
                <div className="flex gap-4 items-start">
                    <div className="flex flex-col gap-0.5 pt-5">
                        {['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((d, i) => (
                            <span key={i} className="text-[9px] font-medium text-muted h-[14px] leading-[14px]">{d}</span>
                        ))}
                    </div>
                    <div className="grid grid-rows-7 grid-flow-col gap-0.5">
                        {heatmap.map((level, i) => (
                            <div key={i}
                                className="w-[14px] h-[14px] rounded-[3px] transition-colors"
                                style={{ background: heatmapColors[level] }}
                                title={`${level} sessions`} />
                        ))}
                    </div>
                </div>
                <div className="flex items-center gap-2 mt-3">
                    <span className="text-[9px] text-muted">Less</span>
                    {heatmapColors.map((c, i) => (
                        <div key={i} className="w-3 h-3 rounded-[2px]" style={{ background: c }} />
                    ))}
                    <span className="text-[9px] text-muted">More</span>
                </div>
            </div>

            {/* Recent Sessions */}
            {sessions.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-sm font-semibold uppercase tracking-widest text-muted mb-3">
                        Recent Sessions
                    </h3>
                    <div className="space-y-2">
                        {sessions.slice(0, 5).map((s) => (
                            <div key={s.id} className="card p-3 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-ink">{s.subject}</p>
                                    <p className="text-xs text-muted">{new Date(s.startedAt).toLocaleDateString()}</p>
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
