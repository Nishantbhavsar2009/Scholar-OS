import { useState, useEffect } from 'react';
import { X, RefreshCw, ArrowRight, Trash2, Plus, RefreshCcw } from 'lucide-react';
import { previewOutbound } from '@/lib/syncService';
import { toast } from 'sonner';

export default function SyncPreviewModal({ open, onClose, onConfirm }) {
    const [previewContent, setPreviewContent] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (open) {
            setLoading(true);
            previewOutbound()
                .then(data => setPreviewContent(data))
                .catch(err => toast.error('Failed to generate sync preview: ' + err.message))
                .finally(() => setLoading(false));
        }
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center animate-fade-in">
            <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-lg bg-cream rounded-2xl shadow-xl overflow-hidden animate-slide-up border border-border">
                <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-cream-light">
                    <h2 className="text-lg font-bold text-ink flex items-center gap-2">
                        <RefreshCcw size={18} className="text-teal" /> Preview Google Sync
                    </h2>
                    <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-border/30">
                        <X size={16} className="text-muted" />
                    </button>
                </div>

                <div className="p-5 max-h-[60vh] overflow-y-auto">
                    {loading ? (
                        <div className="flex justify-center p-8">
                            <RefreshCw className="animate-spin text-muted" size={24} />
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {previewContent?.total === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-sm text-muted">No outbound changes pending.</p>
                                </div>
                            ) : (
                                <>
                                    <p className="text-xs text-muted leading-relaxed">
                                        The following changes will be pushed from your local calendar to Google Calendar.
                                    </p>

                                    {previewContent.push.length > 0 && (
                                        <div>
                                            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink mb-2">To Add / Update</h3>
                                            <div className="space-y-2">
                                                {previewContent.push.map(ev => (
                                                    <div key={ev.id} className="flex items-start gap-2 p-2 rounded-lg bg-cream-light border border-border text-sm">
                                                        <Plus size={14} className="text-teal mt-0.5" />
                                                        <div>
                                                            <p className="font-semibold text-ink">{ev.title}</p>
                                                            <p className="text-xs text-muted">{new Date(ev.startISO).toLocaleString()} <ArrowRight size={10} className="inline mx-1" /> {new Date(ev.endISO).toLocaleString()}</p>
                                                            {ev.googleEventId && <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] bg-amber-400/20 text-amber-700">Update Existing Event</span>}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {previewContent.delete.length > 0 && (
                                        <div>
                                            <h3 className="text-xs font-semibold uppercase tracking-widest text-ink mb-2">To Delete</h3>
                                            <div className="space-y-2">
                                                {previewContent.delete.map(ev => (
                                                    <div key={ev.id} className="flex items-start gap-2 p-2 rounded-lg bg-coral/5 border border-coral/20 text-sm">
                                                        <Trash2 size={14} className="text-coral mt-0.5" />
                                                        <div>
                                                            <p className="font-semibold text-ink line-through opacity-80">{ev.title}</p>
                                                            <p className="text-xs text-coral">Will remove from Google Calendar</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex gap-3 px-5 py-4 border-t border-border/50 bg-cream-light">
                    <button onClick={onClose} disabled={loading} className="flex-1 h-10 rounded-xl font-bold text-sm bg-cream-dark hover:bg-border text-ink disabled:opacity-50">
                        Cancel
                    </button>
                    <button onClick={onConfirm} disabled={loading || previewContent?.total === 0} 
                            className="flex-1 h-10 rounded-xl font-bold text-sm bg-teal text-white hover:bg-teal/90 disabled:opacity-50 flex items-center justify-center gap-2">
                        Execute Sync
                    </button>
                </div>
            </div>
        </div>
    );
}
