import { Play, Pause, SkipForward, Square } from 'lucide-react';

/**
 * Timer Component — SVG Ring Pomodoro Timer
 *
 * Props:
 * @param {number} minutes       - Minutes remaining (display)
 * @param {number} seconds       - Seconds remaining (display)
 * @param {number} progress      - 0..1 progress float
 * @param {boolean} isRunning    - Whether timer is active
 * @param {string} subject       - Current study subject
 * @param {number} currentSession - Current session number (1-4)
 * @param {() => void} onPlay
 * @param {() => void} onPause
 * @param {() => void} onSkip
 * @param {() => void} onStop
 *
 * States: idle, running, paused, break, completed
 * TODO: Implement actual countdown logic (currently display-only)
 */
export default function Timer({
    minutes = 32,
    seconds = 14,
    progress = 0.65,
    isRunning = false,
    subject = 'Math',
    currentSession = 2,
    onPlay,
    onPause,
    onSkip,
    onStop,
}) {
    const radius = 120;
    const strokeWidth = 10;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);
    const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    return (
        <div className="flex flex-col items-center gap-6 p-8" data-testid="timer-panel">
            {/* Subject label */}
            <p className="text-sm font-semibold uppercase tracking-widest text-muted">
                {subject}
            </p>

            {/* SVG Timer Ring */}
            <div className="relative">
                <svg
                    width="280"
                    height="280"
                    viewBox="0 0 280 280"
                    className={isRunning ? 'animate-timer-glow' : ''}
                >
                    {/* Background ring */}
                    <circle
                        cx="140" cy="140" r={radius}
                        fill="none"
                        stroke="#EBE7DB"
                        strokeWidth={strokeWidth}
                    />
                    {/* Progress ring */}
                    <circle
                        cx="140" cy="140" r={radius}
                        fill="none"
                        stroke="#44A194"
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 140 140)"
                        className="transition-all duration-1000 ease-linear"
                    />
                    {/* Time display */}
                    <text
                        x="140" y="130"
                        textAnchor="middle"
                        className="text-5xl font-bold font-mono fill-ink"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                        {timeDisplay}
                    </text>
                    <text x="140" y="160" textAnchor="middle" className="text-sm font-medium fill-muted">
                        remaining
                    </text>
                </svg>
            </div>

            {/* Session dots */}
            <div className="flex gap-2" data-testid="session-dots">
                {[1, 2, 3, 4].map((n) => (
                    <div
                        key={n}
                        className={`w-3 h-3 rounded-full transition-colors
              ${n < currentSession ? 'bg-teal' : n === currentSession ? 'bg-teal animate-pulse-dot' : 'bg-cream-dark'}`}
                        aria-label={`Session ${n}${n === currentSession ? ' (current)' : ''}`}
                    />
                ))}
            </div>

            {/* Controls */}
            <div className="flex items-center gap-4">
                {isRunning ? (
                    <button
                        onClick={onPause}
                        data-testid="timer-pause"
                        className="h-14 w-14 rounded-full bg-cream-dark flex items-center justify-center
                       hover:bg-cream-dark/80 active:scale-95 transition-all"
                        aria-label="Pause timer"
                    >
                        <Pause size={24} className="text-ink" />
                    </button>
                ) : (
                    <button
                        onClick={onPlay}
                        data-testid="timer-play"
                        className="h-14 w-14 rounded-full bg-teal flex items-center justify-center
                       text-white hover:bg-teal/90 active:scale-95 transition-all shadow-md"
                        aria-label="Start timer"
                    >
                        <Play size={24} className="ml-1" />
                    </button>
                )}
                <button
                    onClick={onSkip}
                    data-testid="timer-skip"
                    className="h-10 w-10 rounded-full bg-cream-dark flex items-center justify-center
                     hover:bg-cream-dark/80 active:scale-95 transition-all"
                    aria-label="Skip to next session"
                >
                    <SkipForward size={18} className="text-muted" />
                </button>
                <button
                    onClick={onStop}
                    data-testid="timer-stop"
                    className="h-10 w-10 rounded-full bg-cream-dark flex items-center justify-center
                     hover:bg-cream-dark/80 active:scale-95 transition-all"
                    aria-label="Stop timer"
                >
                    <Square size={16} className="text-muted" />
                </button>
            </div>
        </div>
    );
}
