import { useState, useEffect } from 'react';
import { X, Calendar as CalendarIcon, Trash2, Edit2, Save } from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';
import { autoSyncOutbound } from '@/lib/syncService';

export default function EventDetailModal({ open, event, onClose, onUpdated }) {
    const [isEditing, setIsEditing] = useState(false);
    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open && event) {
            setTitle(event.title);
            // event.date is a Date object from Calendar.jsx's load()
            // We need to fetch the raw DB entry if we want to edit it.
            // But if it's a task or exam, we shouldn't let them edit it here.
            
            // Just map what we have
            const dStr = event.date.toISOString();
            setDate(dStr.substring(0, 10));
            setStartTime(dStr.substring(11, 16));
            
            // End time approx 1 hour later if not available
            const eDate = event.raw?.endISO ? new Date(event.raw.endISO) : new Date(event.date.getTime() + 60*60*1000);
            setEndTime(eDate.toISOString().substring(11, 16));
            setIsEditing(false);
        } else {
            setTitle('');
            setDate('');
            setStartTime('');
            setEndTime('');
            setIsEditing(false);
        }
    }, [open, event]);

    if (!open || !event) return null;

    const isTaskOrExam = !event.raw; // If it doesn't have the raw calendarEvent object, it's a task/exam

    async function handleSave(e) {
        e.preventDefault();
        if (!title.trim() || !date || !startTime || !endTime) {
            toast.error('Please fill all fields');
            return;
        }

        setSaving(true);
        try {
            const startISO = `${date}T${startTime}:00`;
            const endISO = `${date}T${endTime}:00`;

            if (event.raw?.id) {
                // Update existing
                await db.calendarEvents.update(event.raw.id, {
                    title: title.trim(),
                    startISO,
                    endISO,
                    syncState: event.raw.googleEventId ? 'pending_push' : 'pending_push', // always push changes
                    updatedAt: new Date().toISOString()
                });
                toast.success('Event updated');
            } else {
                // Create new (should be handled by NewEventModal normally, but just in case)
                await db.calendarEvents.add({
                    title: title.trim(),
                    startISO,
                    endISO,
                    source: 'local',
                    syncState: 'pending_push',
                    conflictState: 'none',
                    updatedAt: new Date().toISOString()
                });
                toast.success('Event created');
            }

            // Trigger non-blocking auto sync
            autoSyncOutbound().catch(console.error);

            onUpdated();
            onClose();
        } catch (err) {
            toast.error('Failed to save event: ' + err.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!confirm("Are you sure you want to delete this event?")) return;
        
        try {
            if (event.raw.googleEventId) {
                // If it's a synced event, mark for deletion rather than actual deletion
                await db.calendarEvents.update(event.raw.id, {
                    syncState: 'pending_delete'
                });
                toast.success('Event marked for deletion on next sync');
            } else {
                // Purely local event, hard delete
                await db.calendarEvents.delete(event.raw.id);
                toast.success('Event deleted');
            }

            // Trigger non-blocking auto sync
            autoSyncOutbound().catch(console.error);

            onUpdated();
            onClose();
        } catch (err) {
            toast.error('Failed to delete: ' + err.message);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in">
            <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md bg-cream rounded-2xl shadow-xl overflow-hidden animate-slide-up border border-border">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-cream-light">
                    <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                        <CalendarIcon size={18} className="text-teal" /> Event Details
                    </h2>
                    <div className="flex items-center gap-2">
                        {!isTaskOrExam && !isEditing && (
                            <>
                                <button onClick={() => setIsEditing(true)} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-border/30 text-teal">
                                    <Edit2 size={14} />
                                </button>
                                <button onClick={handleDelete} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-coral/10 text-coral">
                                    <Trash2 size={14} />
                                </button>
                            </>
                        )}
                        <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-border/30">
                            <X size={16} className="text-muted" />
                        </button>
                    </div>
                </div>

                {isEditing && !isTaskOrExam ? (
                    <form onSubmit={handleSave} className="p-5 space-y-4">
                        <div>
                            <label className="text-xs font-semibold uppercase tracking-widest text-muted block mb-1.5">Event Title</label>
                            <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
                                className="w-full h-10 px-3 rounded-xl border border-border bg-cream text-ink text-sm focus:ring-2 focus:ring-teal/20" />
                        </div>

                        <div>
                            <label className="text-xs font-semibold uppercase tracking-widest text-muted block mb-1.5">Date</label>
                            <input type="date" value={date} onChange={e => setDate(e.target.value)}
                                className="w-full h-10 px-3 rounded-xl border border-border bg-cream text-ink text-sm focus:ring-2 focus:ring-teal/20" />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="text-xs font-semibold uppercase tracking-widest text-muted block mb-1.5">Start Time</label>
                                <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl border border-border bg-cream text-ink text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase tracking-widest text-muted block mb-1.5">End Time</label>
                                <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)}
                                    className="w-full h-10 px-3 rounded-xl border border-border bg-cream text-ink text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                        </div>

                        <div className="pt-2 flex gap-3">
                            <button type="button" onClick={() => setIsEditing(false)} className="flex-1 h-10 rounded-xl font-bold text-sm bg-cream-dark hover:bg-border text-ink">
                                Cancel
                            </button>
                            <button type="submit" disabled={saving} className="flex-1 h-10 rounded-xl font-bold text-sm bg-teal text-white hover:bg-teal/90 disabled:opacity-50 flex items-center justify-center gap-2">
                                <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="p-5 space-y-6">
                        <div>
                            <h3 className="text-xl font-bold text-ink">{event.title}</h3>
                            <p className="text-sm text-muted mt-1">{event.date.toLocaleString()}</p>
                        </div>

                        <div className="flex flex-col gap-2">
                            {event.source === 'google' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-[#4285F4]/10 text-[#4285F4] px-2 py-1 rounded w-fit">
                                    <span className="w-2 h-2 rounded-full bg-[#4285F4]" /> Imported from Google Calendar
                                </span>
                            )}
                            {isTaskOrExam && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-steel/10 text-steel px-2 py-1 rounded w-fit">
                                    Read-only (Managed in Tasks/Exams)
                                </span>
                            )}
                            {event.raw?.syncState === 'pending_push' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-amber-400/20 text-amber-500 px-2 py-1 rounded w-fit">
                                    Pending Sync to Google
                                </span>
                            )}
                             {event.raw?.syncState === 'pending_delete' && (
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-coral/10 text-coral px-2 py-1 rounded w-fit">
                                    Marked for Deletion (Awaiting Sync)
                                </span>
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
