import { useState, useEffect } from 'react';
import { Wand2, Play, Eye, RotateCcw, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { checkBridgeHealth } from '@/lib/bridge';

const BRIDGE_URL = import.meta.env.VITE_BRIDGE_URL || 'http://localhost:3001';

export default function MacroStudio() {
    const [templates, setTemplates] = useState([]);
    const [selected, setSelected] = useState(null);
    const [params, setParams] = useState({});
    const [preview, setPreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [runs, setRuns] = useState([]);
    const [bridgeUp, setBridgeUp] = useState(false);

    useEffect(() => {
        loadTemplates();
        checkBridgeHealth().then((h) => setBridgeUp(h.status === 'ok'));
    }, []);

    async function loadTemplates() {
        try {
            const res = await fetch('/memory/macro_templates.json');
            if (!res.ok) throw new Error('not found');
            setTemplates(await res.json());
        } catch {
            // Hardcoded fallback
            setTemplates([
                { id: 'exam-prep-booster', name: 'Exam Prep Booster', description: 'Creates study tasks, sets reminders, starts timer.', params: { examName: { type: 'string', default: 'SAT Math' }, studyDuration: { type: 'number', default: 45 } }, steps: [{ type: 'create_task' }, { type: 'create_task' }, { type: 'create_calendar_event' }, { type: 'start_pomodoro' }] },
                { id: 'deep-work-start', name: 'Deep Work Start', description: 'Sets up distraction-free deep work session.', params: { topic: { type: 'string', default: 'CS Project' }, duration: { type: 'number', default: 90 } }, steps: [{ type: 'create_task' }, { type: 'run_applescript' }, { type: 'start_pomodoro' }] },
                { id: 'end-of-day-review', name: 'End-of-Day Review', description: 'Creates review checklist and morning reminder.', params: { tomorrowTopPriority: { type: 'string', default: 'SAT Prep' } }, steps: [{ type: 'create_task' }, { type: 'create_task' }, { type: 'run_applescript' }] },
            ]);
        }
    }

    function selectTemplate(template) {
        setSelected(template);
        setPreview(null);
        const defaults = {};
        Object.entries(template.params || {}).forEach(([key, def]) => {
            defaults[key] = def.default || '';
        });
        setParams(defaults);
    }

    async function handlePreview() {
        if (!selected || !bridgeUp) return;
        setLoading(true);
        try {
            const res = await fetch(`${BRIDGE_URL}/api/v1/run-macro`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ macroId: selected.id, params, preview: true }),
            });
            const data = await res.json();
            setPreview(data);
            toast.success('Preview generated');
        } catch (err) {
            toast.error(`Preview failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }

    async function handleExecute() {
        if (!selected || !bridgeUp) return;
        setLoading(true);
        try {
            const res = await fetch(`${BRIDGE_URL}/api/v1/run-macro`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ macroId: selected.id, params, preview: false }),
            });
            const data = await res.json();
            
            // Check for frontend-handled actions like reset_habits
            if (data.steps) {
                for (const step of data.steps) {
                    if (step.action === 'reset_habits') {
                        const { db } = await import('@/lib/db');
                        await db.habits.toCollection().modify({ streak: 0 });
                        await db.habitEntries.clear();
                        toast.success('Habit streaks and entries reset');
                    }
                }
            }

            setRuns((prev) => [data, ...prev]);
            toast.success(`Macro "${selected.name}" executed!`);
        } catch (err) {
            toast.error(`Execution failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    }

    async function handleUndo(runId) {
        try {
            const res = await fetch(`${BRIDGE_URL}/api/v1/macro/${runId}/undo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            });
            const data = await res.json();
            toast.info(data.status === 'undone' ? 'Macro undone' : data.message || 'Undo processed');
        } catch (err) {
            toast.error(`Undo failed: ${err.message}`);
        }
    }

    const stepTypeIcon = { create_task: '📝', create_calendar_event: '📅', run_applescript: '💻', 'openclaw.runSkill': '🦞', start_pomodoro: '⏱️' };

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-5xl">
            <div className="flex items-center gap-3 mb-6">
                <Wand2 size={24} className="text-teal" />
                <div>
                    <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Macro Studio</h1>
                    <p className="text-sm text-muted">Automate multi-step workflows</p>
                </div>
                {!bridgeUp && (
                    <span className="ml-auto text-xs font-medium text-coral bg-coral/10 px-2 py-1 rounded-lg flex items-center gap-1">
                        <AlertCircle size={12} /> Bridge offline
                    </span>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Template List */}
                <div className="space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted mb-2">Templates</h3>
                    {templates.map((t) => (
                        <button key={t.id} onClick={() => selectTemplate(t)}
                            className={`w-full card p-4 text-left transition-all hover:-translate-y-0.5
                ${selected?.id === t.id ? 'ring-2 ring-teal/30' : ''}`}>
                            <p className="text-sm font-bold text-ink">{t.name}</p>
                            <p className="text-xs text-muted mt-1">{t.description}</p>
                            <div className="flex gap-1 mt-2">
                                {(t.steps || []).map((s, i) => (
                                    <span key={i} className="text-xs" title={s.type}>{stepTypeIcon[s.type] || '⚡'}</span>
                                ))}
                            </div>
                        </button>
                    ))}
                </div>

                {/* Config + Preview */}
                <div className="lg:col-span-2 space-y-4">
                    {selected ? (
                        <>
                            {/* Params */}
                            <div className="card p-5">
                                <h3 className="text-sm font-semibold text-ink mb-3">Configure: {selected.name}</h3>
                                <div className="space-y-3">
                                    {Object.entries(selected.params || {}).map(([key, def]) => (
                                        <div key={key}>
                                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-1">
                                                {key}
                                            </label>
                                            <input
                                                type={def.type === 'number' ? 'number' : 'text'}
                                                value={params[key] || ''}
                                                onChange={(e) => setParams({ ...params, [key]: e.target.value })}
                                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                                   focus:ring-2 focus:ring-teal/20"
                                            />
                                        </div>
                                    ))}
                                </div>
                                <div className="flex gap-3 mt-4">
                                    <button onClick={handlePreview} disabled={loading || !bridgeUp}
                                        className="h-9 px-4 rounded-btn bg-cream-dark text-ink text-sm font-semibold
                               hover:bg-cream-dark/80 active:scale-95 transition-all flex items-center gap-2
                               disabled:opacity-50">
                                        <Eye size={14} /> Preview
                                    </button>
                                    <button onClick={handleExecute} disabled={loading || !bridgeUp || !preview}
                                        className="h-9 px-4 rounded-btn bg-teal text-white text-sm font-semibold
                               hover:bg-teal/90 active:scale-95 transition-all flex items-center gap-2
                               disabled:opacity-50">
                                        <Play size={14} /> Execute
                                    </button>
                                </div>
                            </div>

                            {/* Preview Results */}
                            {preview && (
                                <div className="card p-5 animate-slide-up">
                                    <h3 className="text-sm font-semibold text-ink mb-3">
                                        {preview.mode === 'preview' ? '👁️ Preview' : '✅ Executed'}
                                    </h3>
                                    <div className="space-y-2">
                                        {(preview.steps || []).map((step, i) => (
                                            <div key={i} className="flex items-center gap-3 p-2 bg-cream-dark/30 rounded-lg">
                                                <span className="text-base">{stepTypeIcon[step.step] || '⚡'}</span>
                                                <div className="flex-1">
                                                    <p className="text-xs font-semibold text-ink">{step.step}</p>
                                                    <p className="text-[10px] text-muted">{step.status}</p>
                                                </div>
                                                {step.status === 'preview' && <Eye size={12} className="text-muted" />}
                                                {step.status === 'executed' && <CheckCircle2 size={12} className="text-teal" />}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="card p-12 text-center">
                            <Wand2 size={32} className="mx-auto text-muted/40 mb-3" />
                            <p className="text-sm text-muted">Select a macro template to get started</p>
                        </div>
                    )}

                    {/* Run History */}
                    {runs.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold uppercase tracking-widest text-muted mb-2">Run History</h3>
                            <div className="space-y-2">
                                {runs.map((run) => (
                                    <div key={run.runId} className="card p-3 flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-ink">{run.macroName}</p>
                                            <p className="text-[10px] text-muted flex items-center gap-1">
                                                <Clock size={10} /> {new Date(run.timestamp).toLocaleTimeString()}
                                            </p>
                                        </div>
                                        {run.undoAvailable && (
                                            <button onClick={() => handleUndo(run.runId)}
                                                className="text-xs font-medium text-coral flex items-center gap-1 hover:underline">
                                                <RotateCcw size={12} /> Undo
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
