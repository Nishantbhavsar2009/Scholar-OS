import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, GripVertical, X, Clock, ListTodo } from 'lucide-react';
import {
    format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
    eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths,
    addWeeks, subWeeks, addDays, subDays, parseISO
} from 'date-fns';
import { db } from '@/lib/db';
import { schedulePreview, scheduleExecute } from '@/lib/bridge';
import { getSyncConfig, syncInbound, executeOutbound } from '@/lib/syncService';
import NewEventModal from '@/components/NewEventModal';
import SyncPreviewModal from '@/components/SyncPreviewModal';
import EventDetailModal from '@/components/EventDetailModal';
import { toast } from 'sonner';

const VIEWS = ['Month', 'Week', 'Day'];

const HOURS = Array.from({ length: 14 }, (_, i) => i + 7); // 7 AM to 8 PM

export default function CalendarPage() {
    const [view, setView] = useState('Month');
    const [current, setCurrent] = useState(new Date());
    const [tasks, setTasks] = useState([]);
    const [events, setEvents] = useState([]);
    const [showTaskPanel, setShowTaskPanel] = useState(false);
    const [dragTask, setDragTask] = useState(null);
    const [dropTarget, setDropTarget] = useState(null);

    // Schedule modal state
    const [scheduleModal, setScheduleModal] = useState(null);
    const [startTime, setStartTime] = useState('09:00');
    const [endTime, setEndTime] = useState('10:00');
    const [previewResult, setPreviewResult] = useState(null);

    const [showEventModal, setShowEventModal] = useState(false);
    const [showSyncPreview, setShowSyncPreview] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState(null);
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncConfig, setSyncConfig] = useState(null);

    async function load() {
        const allTasks = await db.tasks.toArray();
        setTasks(allTasks.filter(t => t.status === 'active').slice(0, 20));

        const exams = await db.exams.toArray();
        const calEvents = await db.calendarEvents.toArray();

        // Check if google sync is enabled
        const conf = await getSyncConfig();
        setSyncConfig(conf);

        setEvents([
            ...exams.map(e => ({ title: `Exam: ${e.name}`, date: new Date(e.date), color: 'bg-coral' })),
            ...allTasks.filter(t => t.dueDate && t.status === 'active').map(t => ({ title: t.title, date: new Date(t.dueDate), color: 'bg-steel' })),
            ...calEvents.map(e => ({ title: e.title, date: parseISO(e.startISO), color: e.source === 'google' ? 'bg-[#4285F4]' : 'bg-teal', source: e.source, raw: e }))
        ]);
    }

    useEffect(() => {
        load();
    }, []);

    function nav(dir) {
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
        return events.filter((e) => isSameDay(e.date, date));
    }

    // ─── Drag & Drop ────────────────────────────────────────────

    function handleDragStart(task) {
        setDragTask(task);
    }

    function handleDragOver(e, day) {
        e.preventDefault();
        setDropTarget(day.toISOString());
    }

    function handleDrop(e, day) {
        e.preventDefault();
        setDropTarget(null);
        if (!dragTask) return;

        // Open schedule modal
        setScheduleModal({ task: dragTask, day });
        setStartTime('09:00');
        setEndTime('10:00');
        setPreviewResult(null);
        setDragTask(null);
    }

    async function handleSchedulePreview() {
        if (!scheduleModal) return;
        const { task, day } = scheduleModal;
        const dateStr = format(day, 'yyyy-MM-dd');
        try {
            const result = await schedulePreview({
                taskId: String(task.id),
                title: task.title,
                startISO: `${dateStr}T${startTime}:00`,
                endISO: `${dateStr}T${endTime}:00`,
            });
            setPreviewResult(result);
        } catch (err) {
            toast.error('Preview failed: ' + err.message);
        }
    }

    async function handleScheduleConfirm() {
        if (!scheduleModal) return;
        const { task, day } = scheduleModal;
        const dateStr = format(day, 'yyyy-MM-dd');
        try {
            const result = await scheduleExecute({
                taskId: String(task.id),
                title: task.title,
                startISO: `${dateStr}T${startTime}:00`,
                endISO: `${dateStr}T${endTime}:00`,
            });
            toast.success(`Scheduled "${task.title}" on ${format(day, 'MMM d')} ${startTime}–${endTime}`);
            setScheduleModal(null);
            setPreviewResult(null);
        } catch (err) {
            toast.error('Schedule failed: ' + err.message);
        }
    }

    async function handleManualSync() {
        if (!syncConfig || !syncConfig.token) {
            toast.error("Google Calendar disconnected. Check Settings.");
            return;
        }

        // If outbound mapping exists, show preview first
        if (syncConfig.syncMode === 'outbound' || syncConfig.syncMode === 'twoway') {
            setShowSyncPreview(true);
            return;
        }

        // Otherwise (inbound only), just execute
        await executeManualSync();
    }

    async function executeManualSync() {
        setShowSyncPreview(false);
        setIsSyncing(true);
        try {
            let inCount = 0; let outSuccess = 0;
            if (syncConfig.syncMode === 'inbound' || syncConfig.syncMode === 'twoway') {
                inCount = await syncInbound(syncConfig.token, syncConfig);
            }
            if (syncConfig.syncMode === 'outbound' || syncConfig.syncMode === 'twoway') {
                const targetCal = syncConfig.calendarIds[0];
                const res = await executeOutbound(syncConfig.token, syncConfig, targetCal);
                outSuccess = res.successCount;
            }
            if (inCount > 0 || outSuccess > 0) {
                toast.success(`Sync complete: ${inCount} imported, ${outSuccess} exported`);
            } else {
                toast.info(`Sync complete. No new changes.`);
            }
            load();
        } catch (err) {
            if (err.message.includes('401')) {
                toast.error("Google session expired. Please reconnect in Settings.");
            } else {
                toast.error("Sync failed: " + err.message);
            }
        } finally {
            setIsSyncing(false);
        }
    }

    return (
        <div className="p-4 md:p-6 lg:p-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Calendar</h1>
                    <div className="flex items-center gap-2">
                        <button onClick={() => nav(-1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-cream-dark transition-colors">
                            <ChevronLeft size={16} className="text-muted" />
                        </button>
                        <span className="text-sm font-semibold text-ink min-w-[140px] text-center">
                            {view === 'Day' ? format(current, 'EEEE, MMM d') : format(current, 'MMMM yyyy')}
                        </span>
                        <button onClick={() => nav(1)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-cream-dark transition-colors">
                            <ChevronRight size={16} className="text-muted" />
                        </button>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {syncConfig?.googleConnected && syncConfig?.token && (
                        <button onClick={handleManualSync} disabled={isSyncing}
                            className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 border border-border bg-cream-light text-muted hover:text-ink
                                        ${isSyncing ? 'opacity-50 cursor-not-allowed' : ''}`}>
                            <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-400 animate-pulse' : 'bg-[#4285F4]'}`} />
                            {isSyncing ? 'Syncing...' : 'Sync'}
                        </button>
                    )}
                    <button onClick={() => setShowEventModal(true)}
                        className="h-8 px-3 rounded-lg text-xs font-semibold bg-cream-dark text-ink hover:bg-border transition-all flex items-center gap-1.5 border border-border">
                        + Event
                    </button>
                    <button onClick={() => setShowTaskPanel(!showTaskPanel)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5
                          ${showTaskPanel ? 'bg-teal text-white' : 'bg-cream-light border border-border text-muted hover:text-ink'}`}>
                        <ListTodo size={14} /> Tasks
                    </button>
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
            </div>

            <div className="flex gap-4">
                {/* ─── Task Sidebar Panel ─── */}
                {showTaskPanel && (
                    <div className="hidden md:block w-56 flex-shrink-0">
                        <div className="card p-3 sticky top-4">
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-3">
                                Drag to schedule
                            </p>
                            <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
                                {tasks.map((task) => (
                                    <div key={task.id}
                                        draggable
                                        onDragStart={() => handleDragStart(task)}
                                        onDragEnd={() => setDragTask(null)}
                                        className="flex items-center gap-2 p-2 rounded-lg bg-cream-dark/30
                                                   hover:bg-cream-dark cursor-grab active:cursor-grabbing
                                                   transition-colors group">
                                        <GripVertical size={12} className="text-muted/40 group-hover:text-muted" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-medium text-ink truncate">{task.title}</p>
                                            <p className="text-[10px] text-muted">{task.subject || 'General'}</p>
                                        </div>
                                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0
                                          ${task.priority === 'high' ? 'bg-coral' : task.priority === 'low' ? 'bg-teal' : 'bg-steel'}`} />
                                    </div>
                                ))}
                                {tasks.length === 0 && (
                                    <p className="text-xs text-muted text-center py-4">No active tasks</p>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* ─── Calendar Grid ─── */}
                <div className="flex-1 min-w-0">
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
                                    const isDragOver = dropTarget === day.toISOString();
                                    return (
                                        <div key={day.toISOString()}
                                            onDragOver={(e) => handleDragOver(e, day)}
                                            onDragLeave={() => setDropTarget(null)}
                                            onDrop={(e) => handleDrop(e, day)}
                                            className={`p-2 bg-cream-light transition-colors
                                              ${!inMonth ? 'opacity-40' : ''}
                                              ${isDragOver ? 'bg-teal/10 ring-2 ring-teal/30 ring-inset' : ''}`}>
                                            <p className={`text-sm font-semibold mb-1.5 w-7 h-7 flex items-center justify-center rounded-full
                                              ${isToday ? 'bg-teal text-white' : 'text-ink'}`}>
                                                {format(day, 'd')}
                                            </p>
                                            <div className="space-y-1">
                                                {events.slice(0, 3).map((ev, i) => (
                                                    <button key={i} onClick={() => setSelectedEvent(ev)} className={`w-full text-left text-[10px] font-medium text-white px-2 py-1 rounded-md ${ev.color} truncate hover:brightness-110 active:scale-95 transition-all outline-none`}>
                                                        {ev.title}
                                                    </button>
                                                ))}
                                                {events.length > 3 && (
                                                    <div className="text-[10px] font-semibold text-muted pl-1">
                                                        +{events.length - 3} more
                                                    </div>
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
                                            const isDragOver = dropTarget === `${day.toISOString()}-${hour}`;
                                            return (
                                                <div key={`${day}-${hour}`}
                                                    onDragOver={(e) => { e.preventDefault(); setDropTarget(`${day.toISOString()}-${hour}`); }}
                                                    onDragLeave={() => setDropTarget(null)}
                                                    onDrop={(e) => {
                                                        e.preventDefault();
                                                        setDropTarget(null);
                                                        if (!dragTask) return;
                                                        setScheduleModal({ task: dragTask, day });
                                                        setStartTime(`${String(hour).padStart(2, '0')}:00`);
                                                        setEndTime(`${String(hour + 1).padStart(2, '0')}:00`);
                                                        setPreviewResult(null);
                                                        setDragTask(null);
                                                    }}
                                                    className={`py-1 px-1 border-b border-l border-border/30 min-h-[52px] transition-colors
                                                      ${isDragOver ? 'bg-teal/10' : ''}`}>
                                                    {events.map((ev, i) => (
                                                        <button key={i} onClick={() => setSelectedEvent(ev)} className={`w-full text-left text-[10px] font-medium text-white px-1.5 py-1 rounded ${ev.color} mb-0.5 outline-none hover:brightness-110 active:scale-95 transition-all`}>
                                                            {ev.title}
                                                        </button>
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
                                    const isDragOver = dropTarget === `day-${hour}`;
                                    return (
                                        <div key={hour}
                                            onDragOver={(e) => { e.preventDefault(); setDropTarget(`day-${hour}`); }}
                                            onDragLeave={() => setDropTarget(null)}
                                            onDrop={(e) => {
                                                e.preventDefault();
                                                setDropTarget(null);
                                                if (!dragTask) return;
                                                setScheduleModal({ task: dragTask, day: current });
                                                setStartTime(`${String(hour).padStart(2, '0')}:00`);
                                                setEndTime(`${String(hour + 1).padStart(2, '0')}:00`);
                                                setPreviewResult(null);
                                                setDragTask(null);
                                            }}
                                            className={`flex border-b border-border/30 min-h-[60px] transition-colors
                                              ${isDragOver ? 'bg-teal/10' : ''}`}>
                                            <div className="w-16 py-3 text-right pr-3 flex-shrink-0">
                                                <span className="text-xs font-mono text-muted">
                                                    {hour > 12 ? `${hour - 12} PM` : `${hour} AM`}
                                                </span>
                                            </div>
                                            <div className="flex-1 py-2 px-2">
                                                {events.map((ev, i) => (
                                                    <button key={i} onClick={() => setSelectedEvent(ev)} className={`w-full text-left text-sm font-medium text-white px-3 py-2 rounded-lg ${ev.color} mb-1 outline-none hover:brightness-110 active:scale-95 transition-all`}>
                                                        {ev.title}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ─── Schedule Modal ─── */}
            {scheduleModal && (
                <div className="fixed inset-0 z-[80] flex items-center justify-center">
                    <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={() => { setScheduleModal(null); setPreviewResult(null); }} />
                    <div className="relative card border border-border/50 shadow-2xl rounded-xl w-full max-w-md mx-4 p-6 animate-slide-up">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-bold text-ink">Schedule Task</h3>
                            <button onClick={() => { setScheduleModal(null); setPreviewResult(null); }}
                                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-cream-dark">
                                <X size={16} className="text-muted" />
                            </button>
                        </div>

                        <div className="mb-4">
                            <p className="text-sm font-medium text-ink">{scheduleModal.task.title}</p>
                            <p className="text-xs text-muted mt-0.5">
                                {format(scheduleModal.day, 'EEEE, MMMM d, yyyy')}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mb-4">
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1">
                                    Start Time
                                </label>
                                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm font-mono text-ink" />
                            </div>
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1">
                                    End Time
                                </label>
                                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm font-mono text-ink" />
                            </div>
                        </div>

                        {/* Preview Result */}
                        {previewResult && (
                            <div className="mb-4 p-3 rounded-lg bg-cream-dark/30">
                                <p className="text-[10px] font-semibold text-muted uppercase tracking-widest mb-2">Preview</p>
                                {previewResult.preview?.map((action, i) => (
                                    <div key={i} className="flex items-center gap-2 text-xs text-ink py-1">
                                        <span className="w-1.5 h-1.5 rounded-full bg-teal" />
                                        <span>{action.action}: {action.title || action.taskId}</span>
                                    </div>
                                ))}
                                {previewResult.warnings?.length > 0 && (
                                    <p className="text-xs text-coral mt-2">⚠ {previewResult.warnings.join(', ')}</p>
                                )}
                            </div>
                        )}

                        <div className="flex gap-2">
                            {!previewResult ? (
                                <button onClick={handleSchedulePreview}
                                    className="flex-1 h-10 rounded-btn bg-steel/10 text-steel text-sm font-semibold
                                               hover:bg-steel/20 transition-all flex items-center justify-center gap-2">
                                    <Clock size={14} /> Preview
                                </button>
                            ) : (
                                <button onClick={handleScheduleConfirm}
                                    className="flex-1 h-10 rounded-btn bg-teal text-white text-sm font-semibold
                                               hover:bg-teal/90 active:scale-95 transition-all">
                                    Confirm & Schedule
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <NewEventModal open={showEventModal} onClose={() => setShowEventModal(false)} onCreated={load} />
            <EventDetailModal open={!!selectedEvent} event={selectedEvent} onClose={() => setSelectedEvent(null)} onUpdated={load} />
            <SyncPreviewModal open={showSyncPreview} onClose={() => setShowSyncPreview(false)} onConfirm={executeManualSync} />
        </div>
    );
}
