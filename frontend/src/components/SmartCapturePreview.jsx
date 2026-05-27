/**
 * SmartCapturePreview.jsx
 * Shared editable preview list for parsed tasks.
 * Used by QuickCaptureVoice, NewTaskModal, and inline capture.
 */
import { Check, Loader2, X, Calendar, BookOpen, Tag } from 'lucide-react';

const PRIORITY_COLORS = {
    high: 'bg-coral/15 text-coral border-coral/30',
    medium: 'bg-steel/15 text-steel border-steel/30',
    low: 'bg-teal/15 text-teal border-teal/30',
};

function formatDate(iso) {
    if (!iso) return null;
    try {
        const d = new Date(iso);
        const opts = { weekday: 'short', month: 'short', day: 'numeric' };
        const time = d.getHours() !== 12 || d.getMinutes() !== 0;
        if (time) opts.hour = 'numeric';
        if (time) opts.minute = '2-digit';
        return d.toLocaleDateString('en-US', opts);
    } catch { return iso; }
}

export default function SmartCapturePreview({ tasks, onUpdate, onRemove, onSaveAll, onDiscard, saving }) {
    if (!tasks || tasks.length === 0) return null;

    return (
        <div className="space-y-2 animate-slide-up">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted mb-2">
                {tasks.length > 1 ? `${tasks.length} Parsed Tasks` : 'Parsed Task'} — review before saving
            </p>

            {tasks.map((t, i) => (
                <div key={i} className="card rounded-xl p-3 space-y-2">
                    {/* Row 1: Title + remove */}
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={t.title}
                            onChange={(e) => onUpdate(i, 'title', e.target.value)}
                            className="flex-1 text-sm font-medium bg-transparent outline-none text-ink placeholder:text-muted/50"
                            placeholder="Task title"
                        />
                        <button onClick={() => onRemove(i)}
                            className="text-muted/40 hover:text-coral transition-colors flex-shrink-0"
                            aria-label="Remove task">
                            <X size={14} />
                        </button>
                    </div>

                    {/* Row 2: Chips */}
                    <div className="flex flex-wrap gap-1.5">
                        {/* Priority */}
                        <select
                            value={t.priority}
                            onChange={(e) => onUpdate(i, 'priority', e.target.value)}
                            className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border cursor-pointer bg-transparent
                                ${PRIORITY_COLORS[t.priority]}`}
                        >
                            <option value="high">High</option>
                            <option value="medium">Medium</option>
                            <option value="low">Low</option>
                        </select>

                        {/* Subject */}
                        {t.subject && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-teal/10 text-teal border border-teal/20 flex items-center gap-1">
                                <BookOpen size={10} /> {t.subject}
                            </span>
                        )}

                        {/* Chapter */}
                        {t.chapter && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-steel/10 text-steel border border-steel/20">
                                Ch. {t.chapter}
                            </span>
                        )}

                        {/* Date/Time */}
                        {t.dueDate && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-coral/10 text-coral border border-coral/20 flex items-center gap-1">
                                <Calendar size={10} />
                                {formatDate(t.dueDate)}
                                {t.endDate && ` — ${formatDate(t.endDate)}`}
                            </span>
                        )}

                        {/* Tags */}
                        {(t.tags || []).map((tag, ti) => (
                            <span key={ti} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-cream-dark text-muted flex items-center gap-1">
                                <Tag size={9} /> {tag}
                            </span>
                        ))}

                        {/* Confidence */}
                        {t.confidence === 'low' && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-yellow-100 text-yellow-700 border border-yellow-200">
                                ⚠ ambiguous
                            </span>
                        )}
                    </div>
                </div>
            ))}

            {/* Actions */}
            <div className="flex gap-2 mt-3">
                <button onClick={onSaveAll} disabled={saving}
                    className="h-9 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                               hover:bg-teal/90 active:scale-95 transition-all flex items-center gap-2 disabled:opacity-60">
                    {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    Save {tasks.length} Task{tasks.length !== 1 ? 's' : ''}
                </button>
                <button onClick={onDiscard}
                    className="h-9 px-4 rounded-btn bg-cream-dark text-ink text-sm font-semibold
                               hover:bg-cream-dark/80 active:scale-95 transition-all">
                    Discard
                </button>
            </div>
        </div>
    );
}
