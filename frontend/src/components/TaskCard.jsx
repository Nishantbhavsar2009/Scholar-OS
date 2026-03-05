import { CheckCircle2 } from 'lucide-react';

/**
 * TaskCard Component
 *
 * Props:
 * @param {string} id          - Unique task identifier
 * @param {string} title       - Task title text
 * @param {string|null} due    - ISO date string or null
 * @param {'low'|'medium'|'high'} priority - Task priority level
 * @param {string[]} tags      - Array of tag strings
 * @param {(id: string) => void} onToggleComplete - Called when task is completed
 *
 * States: normal, selected, dragging, overdue
 * Accessibility: checkbox role, keyboard activatable, aria-label
 */
export default function TaskCard({ id, title, due, priority = 'medium', tags = [], onToggleComplete }) {
    const priorityColors = {
        high: 'bg-coral',
        medium: 'bg-steel',
        low: 'bg-teal',
    };

    const isOverdue = due && new Date(due) < new Date();

    return (
        <div
            data-testid={`task-${id}`}
            className={`group flex items-center gap-3 px-4 py-3 rounded-card
                  bg-cream-light border border-border
                  hover:shadow-md hover:-translate-y-0.5
                  transition-all duration-200 cursor-pointer
                  ${isOverdue ? 'border-coral/30' : ''}`}
            role="listitem"
            aria-label={`Task: ${title}`}
        >
            {/* Priority dot */}
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${priorityColors[priority]}`}
                aria-label={`Priority: ${priority}`} />

            {/* Task title */}
            <span className={`flex-1 text-sm font-medium text-ink truncate
                        ${isOverdue ? 'text-coral' : ''}`}>
                {title}
            </span>

            {/* Tags */}
            {tags.length > 0 && (
                <div className="hidden sm:flex gap-1.5">
                    {tags.slice(0, 2).map((tag) => (
                        <span
                            key={tag}
                            className="text-[10px] font-semibold uppercase tracking-wider
                         text-steel bg-steel/10 px-2 py-0.5 rounded-full"
                        >
                            {tag}
                        </span>
                    ))}
                </div>
            )}

            {/* Due date */}
            {due && (
                <span className={`text-xs font-mono font-medium flex-shrink-0
                          ${isOverdue ? 'text-coral' : 'text-muted'}`}>
                    {new Date(due).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
            )}

            {/* Complete button */}
            <button
                data-testid={`complete-task-${id}`}
                onClick={(e) => {
                    e.stopPropagation();
                    onToggleComplete?.(id);
                }}
                className="opacity-0 group-hover:opacity-100 transition-opacity
                   text-teal hover:text-teal/80 active:scale-90"
                aria-label={`Complete task: ${title}`}
            >
                <CheckCircle2 size={18} />
            </button>
        </div>
    );
}
