import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
    format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
    eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths,
    addWeeks, subWeeks, addDays, subDays,
} from 'date-fns';

const VIEWS = ['Month', 'Week', 'Day'];

const MOCK_EVENTS = [
    { title: 'SAT Math Practice', date: new Date(), color: 'bg-teal', time: '09:00' },
    { title: 'Physics Lab', date: new Date(), color: 'bg-coral', time: '14:00' },
    { title: 'CS Project Review', date: addDays(new Date(), 1), color: 'bg-steel', time: '11:00' },
    { title: 'Basketball Practice', date: addDays(new Date(), 2), color: 'bg-teal', time: '16:00' },
    { title: 'Math Homework', date: addDays(new Date(), 3), color: 'bg-steel', time: '10:00' },
    { title: 'English Essay Draft', date: addDays(new Date(), 5), color: 'bg-coral', time: '13:00' },
];

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7 AM to 8 PM

export default function CalendarPage() {
    const [view, setView] = useState('Month');
    const [current, setCurrent] = useState(new Date());

    function navigate(dir) {
        if (view === 'Month') setCurrent(dir > 0 ? addMonths(current, 1) : subMonths(current, 1));
        else if (view === 'Week') setCurrent(dir > 0 ? addWeeks(current, 1) : subWeeks(current, 1));
        else setCurrent(dir > 0 ? addDays(current, 1) : subDays(current, 1));
    }

    const monthStart = startOfMonth(current);
    const monthEnd = endOfMonth(current);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    const days = eachDayOfInterval({ start: calStart, end: calEnd });

    const weekStart = startOfWeek(current);
    const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) });

    function getEventsForDay(date) {
        return MOCK_EVENTS.filter((e) => isSameDay(e.date, date));
    }

    return (
        <div className="p-4 md:p-6 lg:p-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Calendar</h1>
                    <div className="flex items-center gap-2">
                        <button onClick={() => navigate(-1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center
                         hover:bg-cream-dark transition-colors">
                            <ChevronLeft size={16} className="text-muted" />
                        </button>
                        <span className="text-sm font-semibold text-ink min-w-[140px] text-center">
                            {view === 'Day' ? format(current, 'EEEE, MMM d') : format(current, 'MMMM yyyy')}
                        </span>
                        <button onClick={() => navigate(1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center
                         hover:bg-cream-dark transition-colors">
                            <ChevronRight size={16} className="text-muted" />
                        </button>
                    </div>
                </div>
                <div className="flex bg-cream-light border border-border rounded-lg p-0.5">
                    {VIEWS.map((v) => (
                        <button key={v} onClick={() => setView(v)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all
                ${view === v ? 'bg-teal text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
                            {v}
                        </button>
                    ))}
                </div>
            </div>

            {/* Month View */}
            {view === 'Month' && (
                <div className="card p-3 md:p-4">
                    <div className="grid grid-cols-7 mb-1">
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                            <div key={d} className="text-xs font-semibold uppercase tracking-widest text-muted text-center py-2">
                                {d}
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-7 auto-rows-fr gap-px bg-border/30 rounded-lg overflow-hidden"
                        style={{ minHeight: 'calc(100vh - 180px)' }}>
                        {days.map((day) => {
                            const events = getEventsForDay(day);
                            const isToday = isSameDay(day, new Date());
                            const inMonth = isSameMonth(day, current);
                            return (
                                <div key={day.toISOString()}
                                    className={`p-2 bg-cream-light
                    ${!inMonth ? 'opacity-40' : ''}`}>
                                    <p className={`text-sm font-semibold mb-1.5 w-7 h-7 flex items-center justify-center rounded-full
                    ${isToday ? 'bg-teal text-white' : 'text-ink'}`}>
                                        {format(day, 'd')}
                                    </p>
                                    <div className="space-y-1">
                                        {events.slice(0, 3).map((ev, i) => (
                                            <div key={i} className={`text-[10px] font-medium text-white px-2 py-1 rounded-md ${ev.color} truncate`}>
                                                {ev.title}
                                            </div>
                                        ))}
                                        {events.length > 3 && (
                                            <p className="text-[10px] text-muted font-medium">+{events.length - 3} more</p>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Week View */}
            {view === 'Week' && (
                <div className="card p-4 overflow-x-auto">
                    <div className="grid grid-cols-8 min-w-[700px]">
                        <div className="col-span-1" />
                        {weekDays.map((day) => (
                            <div key={day.toISOString()} className="text-center py-2">
                                <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">
                                    {format(day, 'EEE')}
                                </p>
                                <p className={`text-sm font-bold mt-1 w-8 h-8 mx-auto flex items-center justify-center rounded-full
                  ${isSameDay(day, new Date()) ? 'bg-teal text-white' : 'text-ink'}`}>
                                    {format(day, 'd')}
                                </p>
                            </div>
                        ))}
                    </div>
                    <div className="grid grid-cols-8 min-w-[700px] border-t border-border">
                        {HOURS.map((hour) => (
                            <div key={hour} className="contents">
                                <div className="py-6 px-2 border-b border-border/50 text-right">
                                    <span className="text-[10px] font-mono text-muted">{hour}:00</span>
                                </div>
                                {weekDays.map((day) => {
                                    const events = getEventsForDay(day).filter((e) => parseInt(e.time) === hour);
                                    return (
                                        <div key={`${day}-${hour}`} className="py-1 px-1 border-b border-l border-border/30 min-h-[52px]">
                                            {events.map((ev, i) => (
                                                <div key={i} className={`text-[10px] font-medium text-white px-1.5 py-1 rounded ${ev.color} mb-0.5`}>
                                                    {ev.title}
                                                </div>
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Day View */}
            {view === 'Day' && (
                <div className="card p-4">
                    <div className="space-y-0">
                        {HOURS.map((hour) => {
                            const events = getEventsForDay(current).filter((e) => parseInt(e.time) === hour);
                            return (
                                <div key={hour} className="flex border-b border-border/30 min-h-[60px]">
                                    <div className="w-16 py-3 text-right pr-3 flex-shrink-0">
                                        <span className="text-xs font-mono text-muted">
                                            {hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                                        </span>
                                    </div>
                                    <div className="flex-1 py-2 px-2">
                                        {events.map((ev, i) => (
                                            <div key={i} className={`text-sm font-medium text-white px-3 py-2 rounded-lg ${ev.color} mb-1`}>
                                                {ev.title}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
