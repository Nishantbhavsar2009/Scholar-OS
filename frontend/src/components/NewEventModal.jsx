import { useState } from 'react';
import { X, Calendar as CalendarIcon } from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';
import { autoSyncOutbound } from '@/lib/syncService';

export default function NewEventModal({ open, onClose, onCreated }) {
    const [title, setTitle] = useState('');
    const [date, setDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endTime, setEndTime] = useState('');
    const [saving, setSaving] = useState(false);

    if (!open) return null;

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

            await db.calendarEvents.add({
                title: title.trim(),
                startISO,
                endISO,
                source: 'local',
                syncState: 'pending_push',
                conflictState: 'none',
                updatedAt: new Date().toISOString()
            });

            // Trigger non-blocking auto sync
            autoSyncOutbound().catch(console.error);

            toast.success('Event created');
            onCreated();
            onClose();
        } catch (err) {
            toast.error('Failed to create event: ' + err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center animate-fade-in">
            <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md bg-cream rounded-2xl shadow-xl overflow-hidden animate-slide-up border border-border">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-cream-light">
                    <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                        <CalendarIcon size={18} className="text-teal" /> New Event
                    </h2>
                    <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-border/30">
                        <X size={16} className="text-muted" />
                    </button>
                </div>

                <form onSubmit={handleSave} className="p-5 space-y-4">
                    <div>
                        <label className="text-xs font-semibold uppercase tracking-widest text-muted block mb-1.5">Event Title</label>
                        <input type="text" value={title} onChange={e => setTitle(e.target.value)} autoFocus
                            placeholder="e.g., Doctor Appointment"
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
                        <button type="button" onClick={onClose} className="flex-1 h-10 rounded-xl font-bold text-sm bg-cream-dark hover:bg-border text-ink">
                            Cancel
                        </button>
                        <button type="submit" disabled={saving} className="flex-1 h-10 rounded-xl font-bold text-sm bg-teal text-white hover:bg-teal/90 disabled:opacity-50">
                            {saving ? 'Saving...' : 'Create Event'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
