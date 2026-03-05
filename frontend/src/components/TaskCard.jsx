import { CheckCircle2, Clock, Circle } from 'lucide-react';

const priorityDot = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

/**
 * TaskCard — Single task row with priority, category, tags, due date/time, and completion toggle.
 * Complete button is on the RIGHT side.
 */
export default function TaskCard({ id, title, priority, tags = [], due, category, status, onToggleComplete }) {
    const isOverdue = due && new Date(due) < new Date();
    const hasDueTime = due && due.includes('T');
    const isDone = status === 'done';

    const formattedDue = due
        ? new Date(due).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
        : null;

    const formattedTime = hasDueTime
        ? new Date(due).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
        : null;

    return (
        <div className={`card p-3 flex items-center gap-3 group transition-all
      ${isDone ? 'opacity-50' : ''}
      ${isOverdue && !isDone ? 'border-coral/30 bg-coral/3' : ''}`}>

            {/* Priority Dot */}
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${priorityDot[priority] || 'bg-muted'}`}
                title={`${priority} priority`} />

            {/* Title + Category */}
            <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium truncate ${isDone ? 'line-through text-muted' : 'text-ink'}`}>{title}</p>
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
          ${isOverdue && !isDone ? 'text-coral font-bold' : 'text-muted'}`}>
                    {formattedTime && <Clock size={9} />}
                    {formattedDue}
                    {formattedTime && <span className="text-[9px]">{formattedTime}</span>}
                </span>
            )}

            {/* Complete Toggle — RIGHT SIDE */}
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete?.(id);
                }}
                className={`w-7 h-7 rounded-full border-2 flex items-center justify-center
                   flex-shrink-0 transition-all cursor-pointer
                   ${isDone
                        ? 'bg-teal border-teal text-white'
                        : 'border-border text-muted hover:border-teal hover:text-teal hover:bg-teal/5'}`}
                aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
            >
                {isDone
                    ? <CheckCircle2 size={14} />
                    : <CheckCircle2 size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
            </button>
        </div>
    );
}
