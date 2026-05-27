/**
 * QuickCaptureVoice.jsx
 * Inline voice + smart-parse capture component.
 * Uses shared smartParser and voiceHelper — no embedded parsing logic.
 */
import { useState, useRef, useCallback } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { parseSmartTaskInput } from '@/lib/smartParser';
import { isVoiceSupported, createVoiceSession } from '@/lib/voiceHelper';
import SmartCapturePreview from '@/components/SmartCapturePreview';
import { db } from '@/lib/db';
import { createReminder, checkBridgeHealth } from '@/lib/bridge';
import { toast } from 'sonner';

export default function QuickCaptureVoice({ onTasksCreated }) {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [parsedTasks, setParsedTasks] = useState([]);
    const [saving, setSaving] = useState(false);
    const voiceRef = useRef(null);
    const supported = isVoiceSupported();

    const startListening = useCallback(() => {
        if (!supported) {
            toast.error('Voice not supported in this browser. Try Chrome or Safari.');
            return;
        }

        const session = createVoiceSession({
            onInterim: (text) => setTranscript(text),
            onFinal: (text) => {
                setTranscript(text);
                setIsListening(false);
                const { tasks } = parseSmartTaskInput(text);
                if (tasks.length > 0) {
                    setParsedTasks(tasks);
                } else {
                    toast.info('Could not detect tasks. Try again.');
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
        setParsedTasks([]);
    }, [supported]);

    const stopListening = useCallback(() => {
        voiceRef.current?.stop();
        // Don't set isListening to false here — let the onend handler do it
        // so onFinal fires with the final transcript
    }, []);

    const updateTask = (idx, field, value) => {
        setParsedTasks(prev => {
            const next = [...prev];
            next[idx] = { ...next[idx], [field]: value };
            return next;
        });
    };

    const removeTask = (idx) => {
        setParsedTasks(prev => prev.filter((_, i) => i !== idx));
    };

    /** Sync to Apple Reminders (best-effort) */
    async function syncToReminders(title, dueDate) {
        try {
            const health = await checkBridgeHealth();
            if (health.status === 'ok') {
                await createReminder({ title, dueDate, list: 'Scholar OS', preview: false });
            }
        } catch (err) {
            console.warn('[Voice] Reminder sync failed:', err.message);
        }
    }

    const saveAll = async () => {
        if (parsedTasks.length === 0) return;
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
                // Sync to Apple Reminders
                syncToReminders(t.title.trim(), t.dueDate || null);
                count++;
            }
            toast.success(`Created ${count} task${count !== 1 ? 's' : ''} from voice input`);
            setParsedTasks([]);
            setTranscript('');
            onTasksCreated?.();
        } catch (err) {
            toast.error('Failed: ' + err.message);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="w-full">
            {/* Mic button + live transcript */}
            <div className="flex items-center gap-3">
                <button
                    onClick={isListening ? stopListening : startListening}
                    title={isListening ? 'Stop recording' : 'Start voice capture'}
                    aria-label={isListening ? 'Stop voice recording' : 'Start voice recording'}
                    className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90
                        ${isListening
                            ? 'bg-coral text-white animate-pulse shadow-lg shadow-coral/30'
                            : 'bg-teal/10 text-teal hover:bg-teal/20'
                        }`}
                >
                    {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>

                {isListening && (
                    <p className="text-xs text-muted italic flex-1 truncate">
                        {transcript || 'Listening… speak your tasks'}
                    </p>
                )}

                {!isListening && parsedTasks.length === 0 && (
                    <p className="text-xs text-muted">
                        {supported ? 'Click mic to speak tasks' : 'Voice not supported — use text input instead'}
                    </p>
                )}
            </div>

            {/* Parsed task previews */}
            {parsedTasks.length > 0 && (
                <div className="mt-3">
                    <SmartCapturePreview
                        tasks={parsedTasks}
                        onUpdate={updateTask}
                        onRemove={removeTask}
                        onSaveAll={saveAll}
                        onDiscard={() => { setParsedTasks([]); setTranscript(''); }}
                        saving={saving}
                    />
                </div>
            )}
        </div>
    );
}
