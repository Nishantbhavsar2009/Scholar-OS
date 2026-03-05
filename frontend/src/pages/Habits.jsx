import { useState, useEffect } from 'react';
import { Flame, CheckCircle2, Plus, TrendingUp } from 'lucide-react';
import { db, seedMockDataIfEmpty } from '@/lib/db';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Habits() {
    const [habits, setHabits] = useState([]);
    const [view, setView] = useState('grid');
    const [showForm, setShowForm] = useState(false);
    const [newName, setNewName] = useState('');

    // Generate a mock 7-day checkin grid
    const [checkins, setCheckins] = useState({});

    useEffect(() => {
        loadHabits();
    }, []);

    async function loadHabits() {
        await seedMockDataIfEmpty();
        const all = await db.habits.toArray();
        setHabits(all);
        // Mock checkins for the week
        const mock = {};
        all.forEach((h) => {
            mock[h.id] = WEEKDAYS.map((_, i) => i < new Date().getDay() ? Math.random() > 0.3 : false);
        });
        setCheckins(mock);
    }

    async function addHabit(e) {
        e.preventDefault();
        if (!newName.trim()) return;
        await db.habits.add({
            name: newName.trim(),
            streak: 0,
            createdAt: new Date().toISOString(),
        });
        setNewName('');
        setShowForm(false);
        loadHabits();
    }

    function toggleCheckin(habitId, dayIdx) {
        setCheckins((prev) => {
            const updated = { ...prev };
            const days = [...(updated[habitId] || Array(7).fill(false))];
            days[dayIdx] = !days[dayIdx];
            updated[habitId] = days;
            return updated;
        });
    }

    const completionToday = habits.length > 0
        ? Math.round((habits.filter((h) => {
            const ci = checkins[h.id];
            const todayIdx = Math.min(new Date().getDay() - 1, 6);
            return ci && ci[todayIdx >= 0 ? todayIdx : 6];
        }).length / habits.length) * 100)
        : 0;

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Habits</h1>
                    <p className="text-sm text-muted mt-1">{completionToday}% complete today</p>
                </div>
                <div className="flex gap-2">
                    <div className="flex bg-cream-light border border-border rounded-lg p-0.5">
                        {['grid', 'list'].map((v) => (
                            <button key={v} onClick={() => setView(v)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all capitalize
                  ${view === v ? 'bg-teal text-white' : 'text-muted hover:text-ink'}`}>
                                {v}
                            </button>
                        ))}
                    </div>
                    <button onClick={() => setShowForm(!showForm)}
                        className="h-8 px-3 rounded-btn bg-teal text-white text-xs font-semibold
                       hover:bg-teal/90 active:scale-95 transition-all flex items-center gap-1">
                        <Plus size={14} /> Add
                    </button>
                </div>
            </div>

            {/* Create Form */}
            {showForm && (
                <form onSubmit={addHabit} className="card p-4 mb-6 flex gap-3 animate-slide-up">
                    <input autoFocus type="text" value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="New habit name…"
                        className="flex-1 h-9 px-3 rounded-lg bg-cream border border-border text-sm
                       focus:ring-2 focus:ring-teal/20" />
                    <button type="submit"
                        className="h-9 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                       hover:bg-teal/90 active:scale-95 transition-all">
                        Add
                    </button>
                </form>
            )}

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                    { label: 'Current Streaks', value: habits.reduce((sum, h) => sum + h.streak, 0), icon: Flame, color: 'text-coral' },
                    { label: 'Habits Active', value: habits.length, icon: TrendingUp, color: 'text-teal' },
                    { label: 'Completion', value: `${completionToday}%`, icon: CheckCircle2, color: 'text-steel' },
                ].map((stat) => (
                    <div key={stat.label} className="card p-4 text-center">
                        <stat.icon size={18} className={`mx-auto mb-2 ${stat.color}`} />
                        <p className="text-2xl font-bold font-tabular text-ink">{stat.value}</p>
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mt-1">{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Grid View */}
            {view === 'grid' && (
                <div className="card p-5">
                    {/* Header */}
                    <div className="grid grid-cols-[1fr_repeat(7,48px)_80px] gap-2 mb-3 items-center">
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">Habit</span>
                        {WEEKDAYS.map((d) => (
                            <span key={d} className="text-[10px] font-semibold uppercase tracking-widest text-muted text-center">{d}</span>
                        ))}
                        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted text-center">Streak</span>
                    </div>

                    {/* Rows */}
                    <div className="space-y-2">
                        {habits.map((h) => (
                            <div key={h.id} className="grid grid-cols-[1fr_repeat(7,48px)_80px] gap-2 items-center py-2 border-t border-border/30">
                                <span className="text-sm font-medium text-ink truncate">{h.name}</span>
                                {WEEKDAYS.map((_, i) => {
                                    const done = checkins[h.id]?.[i] || false;
                                    return (
                                        <button key={i} onClick={() => toggleCheckin(h.id, i)}
                                            className={`w-8 h-8 rounded-lg mx-auto flex items-center justify-center
                                  transition-all active:scale-90
                        ${done ? 'bg-teal text-white' : 'bg-cream-dark/50 hover:bg-cream-dark'}`}>
                                            {done && <CheckCircle2 size={14} />}
                                        </button>
                                    );
                                })}
                                <div className="flex items-center justify-center gap-1">
                                    <Flame size={14} className="text-coral" />
                                    <span className="text-sm font-bold font-tabular text-coral">{h.streak}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* List View */}
            {view === 'list' && (
                <div className="space-y-3">
                    {habits.map((h) => {
                        const weekDone = (checkins[h.id] || []).filter(Boolean).length;
                        const pct = Math.round((weekDone / 7) * 100);
                        return (
                            <div key={h.id} className="card p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-semibold text-ink">{h.name}</span>
                                    <div className="flex items-center gap-1">
                                        <Flame size={14} className="text-coral" />
                                        <span className="text-sm font-bold text-coral">{h.streak}</span>
                                    </div>
                                </div>
                                <div className="w-full h-2 bg-cream-dark rounded-full overflow-hidden">
                                    <div className="h-full bg-teal rounded-full transition-all duration-500"
                                        style={{ width: `${pct}%` }} />
                                </div>
                                <p className="text-xs text-muted mt-1">{weekDone}/7 this week · {pct}%</p>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
