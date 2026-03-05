import { useState, useEffect, useMemo } from 'react';
import { Clock, Filter, ChevronDown } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';

/**
 * Study History Page
 * Reverse-chronological log of all focus sessions with subject & date filters.
 */

const SUBJECT_COLORS = {
    Physics: '#44A194', Chemistry: '#EC8F8D', Math: '#537D96',
    Coding: '#6C5CE7', 'SAT Prep': '#FDCB6E', General: '#999',
};

export default function StudyHistory() {
    const [sessions, setSessions] = useState([]);
    const [subjectFilter, setSubjectFilter] = useState('All');
    const [dateRange, setDateRange] = useState('7'); // days

    useEffect(() => {
        async function load() {
            await seedMockDataIfEmpty();
            const all = await db.focusSessions.reverse().toArray();
            setSessions(all);
        }
        load();
    }, []);

    const subjects = useMemo(() => {
        const set = new Set(sessions.map((s) => s.subject || 'General'));
        return ['All', ...Array.from(set).sort()];
    }, [sessions]);

    const filtered = useMemo(() => {
        let result = sessions;
        const cutoff = new Date(Date.now() - Number(dateRange) * 24 * 60 * 60 * 1000);

        if (dateRange !== 'all') {
            result = result.filter((s) => new Date(s.startedAt) >= cutoff);
        }
        if (subjectFilter !== 'All') {
            result = result.filter((s) => (s.subject || 'General') === subjectFilter);
        }
        return result;
    }, [sessions, subjectFilter, dateRange]);

    const totalMinutes = filtered.reduce((s, sess) => s + (sess.duration || 0), 0);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;

    // Group by date
    const grouped = useMemo(() => {
        const groups = {};
        filtered.forEach((s) => {
            const date = new Date(s.startedAt).toLocaleDateString('en-US', {
                weekday: 'long', month: 'short', day: 'numeric',
            });
            if (!groups[date]) groups[date] = [];
            groups[date].push(s);
        });
        return Object.entries(groups);
    }, [filtered]);

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-4xl">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Study History</h1>
                    <p className="text-sm text-muted mt-1">
                        {filtered.length} sessions · {hours}h {mins}m total
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-6">
                {/* Date Range */}
                <div className="flex bg-cream-light border border-border rounded-lg p-0.5">
                    {[
                        { label: '7d', value: '7' },
                        { label: '30d', value: '30' },
                        { label: '90d', value: '90' },
                        { label: 'All', value: 'all' },
                    ].map((r) => (
                        <button key={r.value} onClick={() => setDateRange(r.value)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all
                ${dateRange === r.value ? 'bg-teal text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
                            {r.label}
                        </button>
                    ))}
                </div>

                {/* Subject filter */}
                <div className="flex gap-1.5 overflow-x-auto">
                    {subjects.map((s) => (
                        <button key={s} onClick={() => setSubjectFilter(s)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-all
                ${subjectFilter === s
                                    ? 'bg-steel/15 text-steel border border-steel/20'
                                    : 'bg-cream-light border border-border text-muted hover:text-ink'}`}>
                            {s !== 'All' && (
                                <span className="inline-block w-2 h-2 rounded-full mr-1.5"
                                    style={{ backgroundColor: SUBJECT_COLORS[s] || '#999' }} />
                            )}
                            {s}
                        </button>
                    ))}
                </div>
            </div>

            {/* Session List grouped by date */}
            <div className="space-y-6">
                {grouped.map(([date, dateSessions]) => (
                    <div key={date}>
                        <div className="flex items-center gap-3 mb-3">
                            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted">{date}</h2>
                            <span className="text-[10px] font-mono text-muted bg-cream-dark px-2 py-0.5 rounded-full">
                                {dateSessions.reduce((s, sess) => s + (sess.duration || 0), 0)}m
                            </span>
                        </div>
                        <div className="space-y-2">
                            {dateSessions.map((s) => (
                                <div key={s.id} className="card p-4 flex items-center justify-between group hover:shadow-md transition-shadow">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                                            style={{ backgroundColor: `${SUBJECT_COLORS[s.subject] || '#999'}15` }}>
                                            <Clock size={16} style={{ color: SUBJECT_COLORS[s.subject] || '#999' }} />
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-ink">{s.subject || 'General'}</p>
                                            <p className="text-[10px] text-muted">
                                                {new Date(s.startedAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                                                {s.quality && ` · ${s.quality}`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-lg font-bold font-mono text-ink">{s.duration}m</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>

            {filtered.length === 0 && (
                <div className="text-center py-16">
                    <Clock size={32} className="text-muted mx-auto mb-3" />
                    <p className="text-muted text-sm">No sessions found</p>
                    <p className="text-xs text-muted mt-1">Complete a focus session to see it here</p>
                </div>
            )}
        </div>
    );
}
