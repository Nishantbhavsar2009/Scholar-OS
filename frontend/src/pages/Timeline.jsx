import { useState, useEffect } from 'react';
import { addDays, format, differenceInDays, startOfWeek, addWeeks } from 'date-fns';
import { db } from '@/lib/db';

const TOTAL_WEEKS = 10;
const today = new Date();
const timelineStart = startOfWeek(today);

export default function Timeline() {
    const [hoveredBar, setHoveredBar] = useState(null);
    const [subjectsData, setSubjectsData] = useState([]);

    useEffect(() => {
        async function load() {
            const allTasks = await db.tasks.toArray();
            const allSubjects = await db.subjects?.toArray() || [];

            // Map colors
            const colorMap = {};
            allSubjects.forEach(s => colorMap[s.name] = s.color);

            // Group tasks by subject
            const grouped = {};
            allTasks.forEach(t => {
                if (!t.dueDate) return; // Only plot tasks with due dates

                const sub = t.subject || 'General';
                if (!grouped[sub]) grouped[sub] = [];

                const createdAt = new Date(t.createdAt || new Date());
                const dueDate = new Date(t.dueDate);

                let startDays = differenceInDays(createdAt, timelineStart);
                let endDays = differenceInDays(dueDate, timelineStart);

                // Clamp or fallback
                if (startDays < 0) startDays = 0;
                if (endDays <= startDays) endDays = startDays + 1;

                grouped[sub].push({
                    label: t.title,
                    start: startDays,
                    end: endDays,
                    status: t.status === 'done' ? 'done' : 'active'
                });
            });

            // Convert to array
            const formattedSubjects = Object.keys(grouped).map((name, idx) => {
                const colors = ['bg-teal', 'bg-coral', 'bg-steel'];
                return {
                    name,
                    color: colors[idx % colors.length], // Fallback simple classes for Tailwind
                    bars: grouped[name]
                };
            });

            setSubjectsData(formattedSubjects);
        }
        load();
    }, []);
    const weekHeaders = Array.from({ length: TOTAL_WEEKS }, (_, i) =>
        format(addWeeks(timelineStart, i), 'MMM d')
    );
    const totalDays = TOTAL_WEEKS * 7;

    const statusStyle = {
        done: 'opacity-60',
        active: '',
        planned: 'opacity-40 border-2 border-dashed',
    };

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink mb-2">Timeline</h1>
            <p className="text-sm text-muted mb-6">
                {format(timelineStart, 'MMM d')} — {format(addWeeks(timelineStart, TOTAL_WEEKS), 'MMM d, yyyy')}
            </p>

            <div className="card p-4 overflow-x-auto">
                {/* Week Headers */}
                <div className="flex mb-1" style={{ paddingLeft: '140px' }}>
                    {weekHeaders.map((w, i) => (
                        <div key={i} className="flex-shrink-0 text-center"
                            style={{ width: `${100 / TOTAL_WEEKS}%` }}>
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted">{w}</span>
                        </div>
                    ))}
                </div>

                {/* Today Marker Line */}
                <div className="relative" style={{ paddingLeft: '140px' }}>
                    <div className="absolute top-0 bottom-0 w-px bg-coral z-10"
                        style={{ left: `calc(140px + ${(differenceInDays(today, timelineStart) / totalDays) * 100}%)` }}>
                        <div className="absolute -top-1 -left-1.5 w-3 h-3 rounded-full bg-coral" />
                    </div>
                </div>

                {/* Subject Rows */}
                <div className="space-y-3">
                    {subjectsData.map((subject) => (
                        <div key={subject.name} className="flex items-start">
                            {/* Subject Label */}
                            <div className="w-[140px] flex-shrink-0 pr-3 pt-2">
                                <span className="text-sm font-semibold text-ink">{subject.name}</span>
                            </div>

                            {/* Gantt Bars */}
                            <div className="flex-1 relative min-h-[48px]">
                                {/* Grid lines */}
                                <div className="absolute inset-0 flex">
                                    {weekHeaders.map((_, i) => (
                                        <div key={i} className="flex-1 border-l border-border/20" />
                                    ))}
                                </div>

                                {/* Bars */}
                                {subject.bars.map((bar, i) => {
                                    const left = (bar.start / totalDays) * 100;
                                    const width = ((bar.end - bar.start) / totalDays) * 100;
                                    return (
                                        <div
                                            key={i}
                                            className={`absolute h-7 rounded-md ${subject.color} ${statusStyle[bar.status]}
                                  flex items-center px-2 cursor-pointer transition-all
                                  hover:shadow-md hover:scale-y-110`}
                                            style={{ left: `${left}%`, width: `${width}%`, top: `${i * 32 + 4}px` }}
                                            onMouseEnter={() => setHoveredBar(`${subject.name}-${i}`)}
                                            onMouseLeave={() => setHoveredBar(null)}
                                        >
                                            <span className="text-[10px] font-semibold text-white truncate">{bar.label}</span>
                                            {hoveredBar === `${subject.name}-${i}` && (
                                                <div className="absolute -top-8 left-0 bg-ink text-white text-[10px] px-2 py-1 rounded shadow-lg whitespace-nowrap z-20">
                                                    {bar.label} · {format(addDays(timelineStart, bar.start), 'MMM d')} – {format(addDays(timelineStart, bar.end), 'MMM d')}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    {subjectsData.length === 0 && (
                        <p className="text-sm text-muted py-8 text-center bg-cream-dark/30 rounded-xl border border-dashed border-border mt-4">
                            No scheduled tasks. Add tasks with due dates to see them on the timeline!
                        </p>
                    )}
                </div>

                {/* Legend */}
                <div className="flex gap-4 mt-6 pt-4 border-t border-border/30">
                    {[
                        { label: 'Done', style: 'bg-teal opacity-60' },
                        { label: 'Active', style: 'bg-teal' },
                        { label: 'Planned', style: 'bg-teal opacity-40 border-2 border-dashed border-teal' },
                    ].map((l) => (
                        <div key={l.label} className="flex items-center gap-2">
                            <div className={`w-6 h-3 rounded ${l.style}`} />
                            <span className="text-[10px] font-semibold text-muted uppercase tracking-widest">{l.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
