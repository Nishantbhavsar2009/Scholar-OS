import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Square } from 'lucide-react';
import { db } from '@/lib/db';
import { toast } from 'sonner';

const FOCUS_DURATION = 25 * 60;
const BREAK_DURATION = 5 * 60;
const LONG_BREAK_DURATION = 15 * 60;
const SESSIONS_BEFORE_LONG_BREAK = 4;

const SUBJECTS = ['Math', 'CS', 'Physics', 'English', 'SAT Prep', 'General'];

export default function Pomodoro() {
    const [secondsLeft, setSecondsLeft] = useState(FOCUS_DURATION);
    const [isRunning, setIsRunning] = useState(false);
    const [isBreak, setIsBreak] = useState(false);
    const [currentSession, setCurrentSession] = useState(1);
    const [subject, setSubject] = useState('Math');
    const [sessions, setSessions] = useState([]);
    const intervalRef = useRef(null);
    const sessionStartRef = useRef(null);

    const totalDuration = isBreak
        ? (currentSession % SESSIONS_BEFORE_LONG_BREAK === 0 ? LONG_BREAK_DURATION : BREAK_DURATION)
        : FOCUS_DURATION;
    const progress = 1 - secondsLeft / totalDuration;
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    const completeSession = useCallback(async () => {
        clearInterval(intervalRef.current);
        setIsRunning(false);

        if (!isBreak) {
            // Save focus session
            const duration = FOCUS_DURATION - secondsLeft;
            await db.focusSessions.add({
                subject,
                duration: Math.round(duration / 60),
                quality: 'good',
                startedAt: sessionStartRef.current || new Date().toISOString(),
            });
            toast.success(`Focus session complete! ${Math.round(duration / 60)} min`);

            // Load sessions
            const all = await db.focusSessions.reverse().limit(8).toArray();
            setSessions(all);

            // Switch to break
            setIsBreak(true);
            const breakLen = currentSession % SESSIONS_BEFORE_LONG_BREAK === 0
                ? LONG_BREAK_DURATION : BREAK_DURATION;
            setSecondsLeft(breakLen);
        } else {
            // Break over → next focus session
            setIsBreak(false);
            setCurrentSession((s) => s + 1);
            setSecondsLeft(FOCUS_DURATION);
            toast.info('Break over — time to focus!');
        }
    }, [isBreak, currentSession, secondsLeft, subject]);

    useEffect(() => {
        if (isRunning) {
            intervalRef.current = setInterval(() => {
                setSecondsLeft((prev) => {
                    if (prev <= 1) {
                        completeSession();
                        return 0;
                    }
                    return prev - 1;
                });
            }, 1000);
        }
        return () => clearInterval(intervalRef.current);
    }, [isRunning, completeSession]);

    useEffect(() => {
        db.focusSessions.reverse().limit(8).toArray().then(setSessions);
    }, []);

    function handlePlay() {
        sessionStartRef.current = new Date().toISOString();
        setIsRunning(true);
    }
    function handlePause() {
        clearInterval(intervalRef.current);
        setIsRunning(false);
    }
    function handleSkip() {
        clearInterval(intervalRef.current);
        setIsRunning(false);
        completeSession();
    }
    function handleStop() {
        clearInterval(intervalRef.current);
        setIsRunning(false);
        setIsBreak(false);
        setSecondsLeft(FOCUS_DURATION);
    }

    const radius = 120;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);
    const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-4xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink mb-8 text-center">
                {isBreak ? '☕ Break Time' : '🎯 Focus Mode'}
            </h1>

            {/* Subject Selector */}
            <div className="flex justify-center gap-2 mb-8">
                {SUBJECTS.map((s) => (
                    <button key={s} onClick={() => !isRunning && setSubject(s)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
              ${subject === s ? 'bg-teal text-white' : 'bg-cream-light border border-border text-muted hover:text-ink'}
              ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {s}
                    </button>
                ))}
            </div>

            {/* Timer */}
            <div className="flex flex-col items-center gap-6">
                <div className="relative">
                    <svg width="280" height="280" viewBox="0 0 280 280"
                        className={isRunning ? 'animate-timer-glow' : ''}>
                        <circle cx="140" cy="140" r={radius} fill="none" stroke="#EBE7DB" strokeWidth="10" />
                        <circle cx="140" cy="140" r={radius} fill="none"
                            stroke={isBreak ? '#EC8F8D' : '#44A194'} strokeWidth="10"
                            strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset}
                            transform="rotate(-90 140 140)"
                            className="transition-all duration-1000 ease-linear" />
                        <text x="140" y="130" textAnchor="middle"
                            className="text-5xl font-bold font-mono fill-ink"
                            style={{ fontVariantNumeric: 'tabular-nums' }}>
                            {timeDisplay}
                        </text>
                        <text x="140" y="160" textAnchor="middle" className="text-sm font-medium fill-muted">
                            {isBreak ? 'break' : subject}
                        </text>
                    </svg>
                </div>

                {/* Session Dots */}
                <div className="flex gap-2">
                    {Array.from({ length: SESSIONS_BEFORE_LONG_BREAK }, (_, i) => i + 1).map((n) => (
                        <div key={n}
                            className={`w-3 h-3 rounded-full transition-colors
                ${n < currentSession ? 'bg-teal' : n === currentSession ? 'bg-teal animate-pulse-dot' : 'bg-cream-dark'}`} />
                    ))}
                </div>

                {/* Controls */}
                <div className="flex items-center gap-4">
                    {isRunning ? (
                        <button onClick={handlePause}
                            className="h-14 w-14 rounded-full bg-cream-dark flex items-center justify-center
                         hover:bg-cream-dark/80 active:scale-95 transition-all">
                            <Pause size={24} className="text-ink" />
                        </button>
                    ) : (
                        <button onClick={handlePlay}
                            className="h-14 w-14 rounded-full bg-teal flex items-center justify-center
                         text-white hover:bg-teal/90 active:scale-95 transition-all shadow-md">
                            <Play size={24} className="ml-1" />
                        </button>
                    )}
                    <button onClick={handleSkip}
                        className="h-10 w-10 rounded-full bg-cream-dark flex items-center justify-center
                       hover:bg-cream-dark/80 active:scale-95 transition-all">
                        <SkipForward size={18} className="text-muted" />
                    </button>
                    <button onClick={handleStop}
                        className="h-10 w-10 rounded-full bg-cream-dark flex items-center justify-center
                       hover:bg-cream-dark/80 active:scale-95 transition-all">
                        <Square size={16} className="text-muted" />
                    </button>
                </div>
            </div>

            {/* Session Log */}
            {sessions.length > 0 && (
                <div className="mt-12">
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4">
                        Recent Sessions
                    </h2>
                    <div className="space-y-2">
                        {sessions.map((s) => (
                            <div key={s.id} className="card p-3 flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-ink">{s.subject}</p>
                                    <p className="text-xs text-muted">{new Date(s.startedAt).toLocaleDateString()}</p>
                                </div>
                                <span className="text-sm font-bold font-mono text-teal">{s.duration}m</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
