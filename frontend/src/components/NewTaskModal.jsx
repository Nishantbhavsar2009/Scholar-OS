/**
 * NewTaskModal.jsx
 * Full-featured task creation modal with:
 *   - Free-text input with "Auto-detect" parser
 *   - Voice input via shared voiceHelper
 *   - Multi-task support via SmartCapturePreview
 *   - Manual field editing
 *   - Scheduling preview + offline queue
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Mic, MicOff, Sparkles, Plus, Loader2, Calendar, Clock, WifiOff } from 'lucide-react';
import { parseSmartTaskInput } from '@/lib/smartParser';
import { isVoiceSupported, createVoiceSession } from '@/lib/voiceHelper';
import SmartCapturePreview from '@/components/SmartCapturePreview';
import { db } from '@/lib/db';
import { schedulePreview, scheduleExecute, checkBridgeHealth } from '@/lib/bridge';
import { toast } from 'sonner';

const PRIORITIES = ['low', 'medium', 'high'];
const PRIORITY_BG = { high: 'bg-coral', medium: 'bg-steel', low: 'bg-teal' };

export default function NewTaskModal({ open, onClose, onCreated }) {
    // Single-task manual form
    const [title, setTitle] = useState('');
    const [subject, setSubject] = useState('');
    const [chapter, setChapter] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [dueTime, setDueTime] = useState('');
    const [priority, setPriority] = useState('medium');
    const [tags, setTags] = useState('');

    // Multi-task mode
    const [parsedTasks, setParsedTasks] = useState([]);
    const [multiMode, setMultiMode] = useState(false);

    // Voice
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const voiceRef = useRef(null);

    // State
    const [saving, setSaving] = useState(false);
    const [bridgeUp, setBridgeUp] = useState(false);
    const [scheduleResult, setScheduleResult] = useState(null);
    const titleRef = useRef(null);

    useEffect(() => {
        if (open) {
            checkBridgeHealth().then(h => setBridgeUp(h.status === 'ok')).catch(() => setBridgeUp(false));
            setTimeout(() => titleRef.current?.focus(), 150);
        }
    }, [open]);

    // Reset on close
    useEffect(() => {
        if (!open) {
            setTitle(''); setSubject(''); setChapter('');
            setDueDate(''); setDueTime('');
            setPriority('medium'); setTags('');
            setParsedTasks([]); setMultiMode(false);
            setTranscript(''); setScheduleResult(null);
            voiceRef.current?.cancel();
            setIsListening(false);
        }
    }, [open]);

    // Keyboard shortcuts
    useEffect(() => {
        if (!open) return;
        function onKeyDown(e) {
            if (e.key === 'Escape') {
                if (isListening) { voiceRef.current?.cancel(); setIsListening(false); }
                else onClose();
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                if (multiMode && parsedTasks.length) saveMultiple();
                else saveSingle();
            }
        }
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [open, isListening, multiMode, parsedTasks, title, subject, chapter, dueDate, dueTime, priority, tags]);

    // ─── Auto-detect ────────────────────────────────────────────────────────────

    function handleAutoDetect() {
        if (!title.trim()) return;
        const { tasks } = parseSmartTaskInput(title);
        if (tasks.length > 1) {
            setParsedTasks(tasks);
            setMultiMode(true);
        } else if (tasks.length === 1) {
            const t = tasks[0];
            setTitle(t.title);
            if (t.subject) setSubject(t.subject);
            if (t.chapter) setChapter(t.chapter);
            if (t.dueDate) {
                const d = new Date(t.dueDate);
                setDueDate(d.toISOString().split('T')[0]);
                if (d.getHours() !== 12 || d.getMinutes() !== 0) {
                    setDueTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
                }
            }
            if (t.priority !== 'medium') setPriority(t.priority);
            if (t.tags.length) setTags(t.tags.join(', '));
            toast.success('Fields auto-filled from input');
        }
    }

    // ─── Voice ──────────────────────────────────────────────────────────────────

    const startVoice = useCallback(() => {
        if (!isVoiceSupported()) {
            toast.error('Voice not supported in this browser. Try Chrome or Safari.');
            return;
        }
        const session = createVoiceSession({
            onInterim: (text) => setTranscript(text),
            onFinal: (text) => {
                setTranscript(text);
                setIsListening(false);
                const { tasks } = parseSmartTaskInput(text);
                if (tasks.length > 1) {
                    setParsedTasks(tasks);
                    setMultiMode(true);
                } else if (tasks.length === 1) {
                    const t = tasks[0];
                    setTitle(t.title);
                    if (t.subject) setSubject(t.subject);
                    if (t.chapter) setChapter(t.chapter);
                    if (t.dueDate) {
                        const d = new Date(t.dueDate);
                        setDueDate(d.toISOString().split('T')[0]);
                        if (d.getHours() !== 12 || d.getMinutes() !== 0) {
                            setDueTime(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
                        }
                    }
                    if (t.priority !== 'medium') setPriority(t.priority);
                    if (t.tags.length) setTags(t.tags.join(', '));
                    toast.success('Voice input parsed');
                } else {
                    setTitle(text);
                }
            },
            onError: (err) => {
                toast.error(`Voice error: ${err}`);
                setIsListening(false);
            },
        });
        voiceRef.current = session;
        session.start();
        setIsListening(true);
        setTranscript('');
    }, []);

    const stopVoice = useCallback(() => {
        voiceRef.current?.stop();
        setIsListening(false);
    }, []);

    // ─── Save ───────────────────────────────────────────────────────────────────

    async function saveSingle() {
        if (!title.trim()) { toast.error('Title is required'); return; }
        setSaving(true);
        try {
            const dueISO = dueDate
                ? new Date(`${dueDate}T${dueTime || '12:00'}:00`).toISOString()
                : null;

            const taskData = {
                title: title.trim(),
                priority,
                status: 'active',
                dueDate: dueISO,
                subject: subject || 'General',
                category: 'General',
                tags: tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [],
                createdAt: new Date().toISOString(),
            };

            await db.tasks.add(taskData);

            // Scheduling preview if date exists
            if (dueISO && bridgeUp) {
                try {
                    const endISO = dueTime
                        ? new Date(new Date(dueISO).getTime() + 60 * 60 * 1000).toISOString()
                        : null;
                    if (endISO) {
                        const preview = await schedulePreview({
                            title: taskData.title,
                            startISO: dueISO,
                            endISO,
                        });
                        setScheduleResult(preview);
                    }
                } catch (err) {
                    console.warn('[NewTaskModal] Schedule preview failed:', err.message);
                }
            } else if (dueISO && !bridgeUp) {
                // Queue offline
                await db.macroQueue.add({
                    macroId: 'schedule-task',
                    params: { title: taskData.title, startISO: dueISO },
                    createdAt: new Date().toISOString(),
                    status: 'pending',
                });
                toast('Scheduling queued — bridge offline', { icon: '📥' });
            }

            toast.success('Task created');
            onCreated?.();
            onClose();
        } catch (err) {
            toast.error('Failed: ' + err.message);
        } finally {
            setSaving(false);
        }
    }

    async function saveMultiple() {
        setSaving(true);
        try {
            let count = 0;
            for (const t of parsedTasks) {
                if (!t.title?.trim()) continue;
                await db.tasks.add({
                    title: t.title.trim(),
                    priority: t.priority || 'medium',
                    status: 'active',
                    dueDate: t.dueDate || null,
                    subject: t.subject || 'General',
                    category: 'General',
                    tags: t.tags || [],
                    createdAt: new Date().toISOString(),
                });

                // Queue scheduling if date exists
                if (t.dueDate && !bridgeUp) {
                    await db.macroQueue.add({
                        macroId: 'schedule-task',
                        params: { title: t.title, startISO: t.dueDate, endISO: t.endDate },
                        createdAt: new Date().toISOString(),
                        status: 'pending',
                    });
                }
                count++;
            }
            toast.success(`Created ${count} task${count !== 1 ? 's' : ''}`);
            onCreated?.();
            onClose();
        } catch (err) {
            toast.error('Failed: ' + err.message);
        } finally {
            setSaving(false);
        }
    }

    // ─── Multi-task helpers ──────────────────────────────────────────────────────

    function updateParsed(idx, field, value) {
        setParsedTasks(prev => {
            const next = [...prev];
            next[idx] = { ...next[idx], [field]: value };
            return next;
        });
    }

    function removeParsed(idx) {
        setParsedTasks(prev => prev.filter((_, i) => i !== idx));
        if (parsedTasks.length <= 1) setMultiMode(false);
    }

    // ─── Render ──────────────────────────────────────────────────────────────────

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="New Task">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-ink/30 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative card w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 animate-slide-up shadow-2xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-5">
                    <h2 className="text-lg font-bold text-ink">New Task</h2>
                    <div className="flex items-center gap-2">
                        {!bridgeUp && (
                            <span className="text-[10px] font-semibold text-coral flex items-center gap-1">
                                <WifiOff size={12} /> Offline
                            </span>
                        )}
                        <button onClick={onClose}
                            className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-cream-dark transition-colors"
                            aria-label="Close">
                            <X size={16} className="text-muted" />
                        </button>
                    </div>
                </div>

                {/* Voice transcript */}
                {isListening && (
                    <div className="mb-4 p-3 rounded-lg bg-coral/5 border border-coral/20 animate-fade-in">
                        <p className="text-xs text-coral font-semibold mb-1">🎤 Listening…</p>
                        <p className="text-sm text-ink italic">{transcript || 'Speak your task(s)…'}</p>
                    </div>
                )}

                {/* Multi-task mode */}
                {multiMode ? (
                    <div>
                        <SmartCapturePreview
                            tasks={parsedTasks}
                            onUpdate={updateParsed}
                            onRemove={removeParsed}
                            onSaveAll={saveMultiple}
                            onDiscard={() => { setParsedTasks([]); setMultiMode(false); }}
                            saving={saving}
                        />
                    </div>
                ) : (
                    <>
                        {/* Title + Auto-detect */}
                        <div className="mb-4">
                            <div className="flex gap-2">
                                <input ref={titleRef} type="text" value={title}
                                    onChange={e => setTitle(e.target.value)}
                                    onKeyDown={e => { if (e.key === 'Enter' && !e.metaKey) { e.preventDefault(); handleAutoDetect(); } }}
                                    placeholder="e.g. learn english ch-1 on tuesday"
                                    className="flex-1 h-11 px-3 rounded-lg bg-cream border border-border text-sm
                                               focus:ring-2 focus:ring-teal/20 focus:border-teal transition-all" />
                                <button onClick={handleAutoDetect} title="Auto-detect subject, date, priority"
                                    className="h-11 px-3 rounded-lg bg-teal/10 text-teal hover:bg-teal/20 transition-all
                                               flex items-center gap-1.5 text-xs font-semibold flex-shrink-0">
                                    <Sparkles size={14} /> Parse
                                </button>
                                {isVoiceSupported() && (
                                    <button onClick={isListening ? stopVoice : startVoice}
                                        title={isListening ? 'Stop recording' : 'Voice input'}
                                        className={`h-11 w-11 rounded-lg flex items-center justify-center transition-all flex-shrink-0
                                            ${isListening
                                                ? 'bg-coral text-white animate-pulse shadow-lg shadow-coral/30'
                                                : 'bg-teal/10 text-teal hover:bg-teal/20'}`}>
                                        {isListening ? <MicOff size={16} /> : <Mic size={16} />}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Subject + Chapter */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Subject</label>
                                <input type="text" value={subject} onChange={e => setSubject(e.target.value)}
                                    placeholder="Physics, Math…"
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Chapter</label>
                                <input type="text" value={chapter} onChange={e => setChapter(e.target.value)}
                                    placeholder="Ch. 1, 2-3"
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                        </div>

                        {/* Priority */}
                        <div className="mb-4">
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Priority</label>
                            <div className="flex gap-1">
                                {PRIORITIES.map(p => (
                                    <button key={p} type="button" onClick={() => setPriority(p)}
                                        className={`flex-1 h-9 rounded-lg text-xs font-semibold capitalize transition-all
                                            ${priority === p ? `${PRIORITY_BG[p]} text-white` : 'bg-cream-light border border-border text-muted hover:text-ink'}`}>
                                        {p}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Date + Time */}
                        <div className="grid grid-cols-2 gap-3 mb-4">
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Date</label>
                                <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                            <div>
                                <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Time</label>
                                <input type="time" value={dueTime} onChange={e => setDueTime(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm focus:ring-2 focus:ring-teal/20" />
                            </div>
                        </div>

                        {/* Tags */}
                        <div className="mb-5">
                            <label className="text-[10px] font-semibold text-muted uppercase tracking-widest block mb-1.5">Tags</label>
                            <input type="text" value={tags} onChange={e => setTags(e.target.value)}
                                placeholder="comma-separated"
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm focus:ring-2 focus:ring-teal/20" />
                        </div>

                        {/* Actions */}
                        <div className="flex gap-2">
                            <button onClick={saveSingle} disabled={saving || !title.trim()}
                                className="flex-1 h-10 rounded-btn bg-teal text-white text-sm font-semibold
                                           hover:bg-teal/90 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50">
                                {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                                Create Task
                            </button>
                            <button onClick={onClose}
                                className="h-10 px-4 rounded-btn bg-cream-dark text-ink text-sm font-semibold
                                           hover:bg-cream-dark/80 active:scale-95 transition-all">
                                Cancel
                            </button>
                        </div>

                        <p className="text-[10px] text-muted text-center mt-3">
                            ⌘Enter to save · Esc to close · Type naturally and press Parse
                        </p>
                    </>
                )}
            </div>
        </div>
    );
}
