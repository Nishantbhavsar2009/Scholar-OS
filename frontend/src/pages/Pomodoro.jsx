import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, Square, SlidersHorizontal, X } from 'lucide-react';
import { db } from '@/lib/db';
import { logSession } from '@/lib/bridge';
import { toast } from 'sonner';

const SUBJECTS = ['Math', 'CS', 'Physics', 'English', 'SAT Prep', 'General'];

const PRESETS = [
    { label: 'Classic', focus: 25, break: 5, longBreak: 15, cycles: 4 },
    { label: 'Short Sprint', focus: 15, break: 3, longBreak: 10, cycles: 4 },
    { label: 'Deep Work', focus: 50, break: 10, longBreak: 20, cycles: 3 },
    { label: 'Study Hour', focus: 45, break: 10, longBreak: 20, cycles: 2 },
    { label: 'Micro Focus', focus: 10, break: 2, longBreak: 5, cycles: 6 },
];

export default function Pomodoro() {
    // Configurable settings
    const [focusMin, setFocusMin] = useState(25);
    const [breakMin, setBreakMin] = useState(5);
    const [longBreakMin, setLongBreakMin] = useState(15);
    const [cycles, setCycles] = useState(4);
    const [showSettings, setShowSettings] = useState(false);

    // Timer state
    const [secondsLeft, setSecondsLeft] = useState(25 * 60);
    const [isRunning, setIsRunning] = useState(false);
    const [isBreak, setIsBreak] = useState(false);
    const [currentSession, setCurrentSession] = useState(1);
    const [subject, setSubject] = useState('Math');
    const [sessions, setSessions] = useState([]);
    const intervalRef = useRef(null);
    const sessionStartRef = useRef(null);

    const focusSecs = focusMin * 60;
    const breakSecs = breakMin * 60;
    const longBreakSecs = longBreakMin * 60;

    const totalDuration = isBreak
        ? (currentSession % cycles === 0 ? longBreakSecs : breakSecs)
        : focusSecs;
    const progress = 1 - secondsLeft / totalDuration;
    const minutes = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;

    const completeSession = useCallback(async () => {
        clearInterval(intervalRef.current);
        setIsRunning(false);

        if (!isBreak) {
            const duration = focusSecs - secondsLeft;
            const durationMin = Math.round(duration / 60);
            const startTime = sessionStartRef.current || new Date().toISOString();
            const endTime = new Date().toISOString();

            // Save to local IndexedDB
            await db.focusSessions.add({
                subject,
                duration: durationMin,
                quality: 'good',
                startedAt: startTime,
            });

            // Also log to bridge (non-blocking, graceful if offline)
            logSession({
                subject,
                durationMinutes: durationMin,
                startTime,
                endTime,
            });

            toast.success(`Focus session complete! ${durationMin} min`);

            const all = await db.focusSessions.reverse().limit(8).toArray();
            setSessions(all);

            setIsBreak(true);
            const bl = currentSession % cycles === 0 ? longBreakSecs : breakSecs;
            setSecondsLeft(bl);
        } else {
            setIsBreak(false);
            setCurrentSession((s) => s + 1);
            setSecondsLeft(focusSecs);
            toast.info('Break over — time to focus!');
        }
    }, [isBreak, currentSession, secondsLeft, subject, focusSecs, breakSecs, longBreakSecs, cycles]);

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
        setCurrentSession(1);
        setSecondsLeft(focusSecs);
    }

    function applyPreset(preset) {
        if (isRunning) return;
        setFocusMin(preset.focus);
        setBreakMin(preset.break);
        setLongBreakMin(preset.longBreak);
        setCycles(preset.cycles);
        setSecondsLeft(preset.focus * 60);
        setCurrentSession(1);
        setIsBreak(false);
        toast.success(`Preset "${preset.label}" applied`);
    }

    function applySettings() {
        if (!isRunning) {
            setSecondsLeft(focusMin * 60);
            setCurrentSession(1);
            setIsBreak(false);
        }
        setShowSettings(false);
        toast.success('Timer settings saved');
    }

    const radius = 175;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - progress);
    const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-center gap-3 mb-8">
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink text-center">
                    {isBreak ? '☕ Break Time' : '🎯 Focus Mode'}
                </h1>
                <button
                    onClick={() => setShowSettings(!showSettings)}
                    disabled={isRunning}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all
            ${showSettings ? 'bg-teal text-white' : 'bg-cream-dark text-muted hover:text-ink'}
            ${isRunning ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                    <SlidersHorizontal size={16} />
                </button>
            </div>

            {/* ─── Settings Panel ─── */}
            {showSettings && (
                <div className="card p-5 mb-8 animate-slide-up">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-semibold uppercase tracking-widest text-muted">
                            Timer Settings
                        </h3>
                        <button onClick={() => setShowSettings(false)}
                            className="w-7 h-7 rounded-md flex items-center justify-center
                         hover:bg-cream-dark transition-colors">
                            <X size={14} className="text-muted" />
                        </button>
                    </div>

                    {/* Duration Inputs */}
                    <div className="grid grid-cols-3 gap-4 mb-5">
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Flow (min)
                            </label>
                            <input
                                type="number" min={1} max={120} value={focusMin}
                                onChange={(e) => setFocusMin(Math.max(1, Math.min(120, Number(e.target.value))))}
                                className="w-full h-10 px-3 rounded-lg bg-cream border border-border text-center
                           text-lg font-bold font-tabular text-ink
                           focus:ring-2 focus:ring-teal/20 focus:border-teal"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Break (min)
                            </label>
                            <input
                                type="number" min={1} max={60} value={breakMin}
                                onChange={(e) => setBreakMin(Math.max(1, Math.min(60, Number(e.target.value))))}
                                className="w-full h-10 px-3 rounded-lg bg-cream border border-border text-center
                           text-lg font-bold font-tabular text-ink
                           focus:ring-2 focus:ring-teal/20 focus:border-teal"
                            />
                        </div>
                        <div>
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                                Cycles
                            </label>
                            <input
                                type="number" min={1} max={12} value={cycles}
                                onChange={(e) => setCycles(Math.max(1, Math.min(12, Number(e.target.value))))}
                                className="w-full h-10 px-3 rounded-lg bg-cream border border-border text-center
                           text-lg font-bold font-tabular text-ink
                           focus:ring-2 focus:ring-teal/20 focus:border-teal"
                            />
                        </div>
                    </div>

                    {/* Long Break */}
                    <div className="mb-5">
                        <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">
                            Long Break after {cycles} cycles (min)
                        </label>
                        <input
                            type="number" min={1} max={60} value={longBreakMin}
                            onChange={(e) => setLongBreakMin(Math.max(1, Math.min(60, Number(e.target.value))))}
                            className="w-32 h-10 px-3 rounded-lg bg-cream border border-border text-center
                         text-lg font-bold font-tabular text-ink
                         focus:ring-2 focus:ring-teal/20 focus:border-teal"
                        />
                    </div>

                    {/* Presets */}
                    <div className="mb-4">
                        <p className="text-[10px] font-semibold text-muted uppercase tracking-widest mb-2">
                            Quick Presets
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {PRESETS.map((p) => (
                                <button key={p.label} onClick={() => applyPreset(p)}
                                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
                    border border-border hover:border-teal/30 hover:bg-teal/5
                    ${focusMin === p.focus && breakMin === p.break && cycles === p.cycles
                                            ? 'bg-teal/10 border-teal/30 text-teal' : 'text-muted'}`}>
                                    {p.label}
                                    <span className="ml-1 opacity-60">{p.focus}/{p.break}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <button onClick={applySettings}
                        className="h-9 px-5 rounded-btn bg-teal text-white text-sm font-semibold
                       hover:bg-teal/90 active:scale-95 transition-all">
                        Apply
                    </button>

                    {/* Summary */}
                    <p className="text-xs text-muted mt-3">
                        {focusMin}m focus → {breakMin}m break × {cycles} cycles → {longBreakMin}m long break
                        &nbsp;·&nbsp; Total: ~{(focusMin + breakMin) * cycles}m per round
                    </p>
                </div>
            )}

            {/* Subject Selector */}
            <div className="flex justify-center flex-wrap gap-2 mb-10">
                {SUBJECTS.map((s) => (
                    <button key={s} onClick={() => !isRunning && setSubject(s)}
                        className={`px-4 py-2 text-sm font-semibold rounded-lg transition-all
              ${subject === s ? 'bg-teal text-white' : 'bg-cream-light border border-border text-muted hover:text-ink'}
              ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        {s}
                    </button>
                ))}
            </div>

            {/* Timer */}
            <div className="flex flex-col items-center gap-8">
                <div className="relative">
                    <svg width="400" height="400" viewBox="0 0 400 400"
                        className={isRunning ? 'animate-timer-glow' : ''}>
                        <circle cx="200" cy="200" r={radius} fill="none" stroke="#EBE7DB" strokeWidth="12" />
                        <circle cx="200" cy="200" r={radius} fill="none"
                            stroke={isBreak ? '#EC8F8D' : '#44A194'} strokeWidth="12"
                            strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset}
                            transform="rotate(-90 200 200)"
                            className="transition-all duration-1000 ease-linear" />
                        <text x="200" y="192" textAnchor="middle" dominantBaseline="middle"
                            className="font-bold font-mono fill-ink"
                            style={{ fontSize: '72px', fontVariantNumeric: 'tabular-nums' }}>
                            {timeDisplay}
                        </text>
                        <text x="200" y="232" textAnchor="middle" className="fill-muted"
                            style={{ fontSize: '18px', fontWeight: 500 }}>
                            {isBreak ? 'break' : subject}
                        </text>
                    </svg>
                </div>

                {/* Session Dots */}
                <div className="flex gap-3">
                    {Array.from({ length: cycles }, (_, i) => i + 1).map((n) => (
                        <div key={n}
                            className={`w-4 h-4 rounded-full transition-colors
                ${n < currentSession ? 'bg-teal' : n === currentSession ? 'bg-teal animate-pulse-dot' : 'bg-cream-dark'}`} />
                    ))}
                </div>

                {/* Controls */}
                <div className="flex items-center gap-5">
                    {isRunning ? (
                        <button onClick={handlePause}
                            className="h-16 w-16 rounded-full bg-cream-dark flex items-center justify-center
                         hover:bg-cream-dark/80 active:scale-95 transition-all">
                            <Pause size={28} className="text-ink" />
                        </button>
                    ) : (
                        <button onClick={handlePlay}
                            className="h-16 w-16 rounded-full bg-teal flex items-center justify-center
                         text-white hover:bg-teal/90 active:scale-95 transition-all shadow-lg">
                            <Play size={28} className="ml-1" />
                        </button>
                    )}
                    <button onClick={handleSkip}
                        className="h-12 w-12 rounded-full bg-cream-dark flex items-center justify-center
                       hover:bg-cream-dark/80 active:scale-95 transition-all">
                        <SkipForward size={20} className="text-muted" />
                    </button>
                    <button onClick={handleStop}
                        className="h-12 w-12 rounded-full bg-cream-dark flex items-center justify-center
                       hover:bg-cream-dark/80 active:scale-95 transition-all">
                        <Square size={18} className="text-muted" />
                    </button>
                </div>

                {/* Current config label */}
                <p className="text-sm text-muted">
                    {focusMin}m / {breakMin}m · cycle {currentSession} of {cycles}
                </p>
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
