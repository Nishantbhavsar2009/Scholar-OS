import { CheckCircle2, Clock } from 'lucide-react';

const priorityDot = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

/**
 * TaskCard — Single task row with priority, category, tags, due date/time, and completion toggle.
 */
export default function TaskCard({ id, title, priority, tags = [], due, category, onToggleComplete }) {
    const isOverdue = due && new Date(due) < new Date();
    const hasDueTime = due && due.includes('T');

    const formattedDue = due
        ? new Date(due).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : null;

    const formattedTime = hasDueTime
        ? new Date(due).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : null;

    return (
        <div className={`card p-3 flex items-center gap-3 group transition-all
      ${isOverdue ? 'border-coral/30 bg-coral/3' : ''}`}>
            {/* Complete Toggle */}
            <button
                onClick={() => onToggleComplete?.(id)}
                className="w-5 h-5 rounded-full border-2 border-border flex items-center justify-center
                   text-muted hover:border-teal hover:text-teal transition-colors flex-shrink-0"
                aria-label="Toggle complete"
            >
                <CheckCircle2 size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>

            {/* Priority Dot */}
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${priorityDot[priority] || 'bg-muted'}`}
                title={`${priority} priority`} />

            {/* Title + Category */}
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink truncate">{title}</p>
                {category && category !== 'General' && (
                    <p className="text-[10px] font-medium text-muted/70 mt-0.5">{category}</p>
                )}
            </div>

            {/* Tags */}
            <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                {tags.slice(0, 2).map((tag) => (
                    <span key={tag}
                        className="text-[9px] font-semibold uppercase tracking-wider
                       text-steel bg-steel/10 px-1.5 py-0.5 rounded-full">
                        {tag}
                    </span>
                ))}
                {tags.length > 2 && (
                    <span className="text-[9px] font-medium text-muted">+{tags.length - 2}</span>
                )}
            </div>

            {/* Due Date + Time */}
            {formattedDue && (
                <span className={`text-[10px] font-mono flex items-center gap-1 flex-shrink-0
          ${isOverdue ? 'text-coral font-bold' : 'text-muted'}`}>
                    {formattedTime && <Clock size={9} />}
                    {formattedDue}
                    {formattedTime && <span className="text-[9px]">{formattedTime}</span>}
                </span>
            )}
        </div>
    );
}
