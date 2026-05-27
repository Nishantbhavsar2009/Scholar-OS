import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Wifi, WifiOff, Shield, Database, Clock, User, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { checkBridgeHealth } from '@/lib/bridge';
import { db } from '@/lib/db';
import GoogleSyncSettings from '@/components/GoogleSyncSettings';

export default function SettingsPage() {
    const [bridge, setBridge] = useState(null);
    const [prefs, setPrefs] = useState(() => {
        const saved = localStorage.getItem('scholar_prefs');
        return saved ? JSON.parse(saved) : {
            name: 'Student',
            focusDuration: 25,
            breakDuration: 5,
            dailyGoal: 240,
            notifications: true,
            sound: true,
            darkMode: false,
        };
    });

    useEffect(() => {
        checkBridgeHealth().then(setBridge).catch(() => setBridge(null));
    }, []);

    function updatePref(key, value) {
        setPrefs((prev) => {
            const next = { ...prev, [key]: value };
            localStorage.setItem('scholar_prefs', JSON.stringify(next));
            if (key === 'darkMode') {
                document.documentElement.classList.toggle('dark', value);
            }
            return next;
        });
        toast.success('Setting updated');
    }

    async function clearAllData() {
        if (!confirm('This will delete ALL local data (tasks, habits, sessions, exams). \n\nClick OK to wipe the slate clean and restart the app.')) return;

        await db.tasks.clear();
        await db.habits.clear();
        await db.habitEntries.clear();
        await db.focusSessions.clear();
        await db.exams.clear();
        await db.subjects.clear();

        toast.success('All local data cleared. Refreshing in 1s...');

        setTimeout(() => {
            window.location.reload();
        }, 1000);
    }

    async function testBridge() {
        const start = performance.now();
        const result = await checkBridgeHealth();
        const latency = Math.round(performance.now() - start);
        setBridge({ ...result, latency });
        toast.info(`Bridge: ${result.status} (${latency}ms)`);
    }

    return (
        <div className="p-4 md:p-8 lg:p-12 animate-fade-in max-w-3xl">
            <div className="flex items-center gap-3 mb-8">
                <SettingsIcon size={24} className="text-muted" />
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-ink">Settings</h1>
            </div>

            {/* Privacy Banner */}
            <div className="card p-5 mb-6 border-2 border-teal/20 bg-teal/5">
                <div className="flex items-start gap-3">
                    <Shield size={20} className="text-teal mt-0.5 flex-shrink-0" />
                    <div>
                        <h3 className="text-sm font-bold text-ink">Privacy-First Design</h3>
                        <p className="text-xs text-muted mt-1">
                            All data is stored locally on your device. Scholar OS never uploads personal data to any server.
                            No accounts, no tracking, no analytics.
                        </p>
                    </div>
                </div>
            </div>

            <div className="space-y-6">
                {/* Profile */}
                <section className="card p-5">
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
                        <User size={14} /> Profile
                    </h2>
                    <div className="space-y-3">
                        <div>
                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-1">Name</label>
                            <input type="text" value={prefs.name}
                                onChange={(e) => updatePref('name', e.target.value)}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <label className="flex items-center justify-between mt-4">
                            <span className="text-sm font-medium text-ink">Dark Mode</span>
                            <button onClick={() => updatePref('darkMode', !prefs.darkMode)}
                                className={`w-11 h-6 rounded-full transition-colors relative
                  ${prefs.darkMode ? 'bg-teal' : 'bg-cream-dark'}`}>
                                <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-transform
                  ${prefs.darkMode ? 'translate-x-5.5' : 'translate-x-0.5'}`}
                                    style={{ transform: prefs.darkMode ? 'translateX(22px)' : 'translateX(2px)' }} />
                            </button>
                        </label>
                    </div>
                </section>

                {/* Focus Settings */}
                <section className="card p-5">
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
                        <Clock size={14} /> Focus Timer
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-1">Focus (min)</label>
                            <input type="number" value={prefs.focusDuration} min={5} max={120}
                                onChange={(e) => updatePref('focusDuration', Number(e.target.value))}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-1">Break (min)</label>
                            <input type="number" value={prefs.breakDuration} min={1} max={30}
                                onChange={(e) => updatePref('breakDuration', Number(e.target.value))}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-1">Daily Goal (min)</label>
                            <input type="number" value={prefs.dailyGoal} min={30} max={720}
                                onChange={(e) => updatePref('dailyGoal', Number(e.target.value))}
                                className="w-full h-9 px-3 rounded-lg bg-cream border border-border text-sm
                           focus:ring-2 focus:ring-teal/20" />
                        </div>
                    </div>
                    <div className="mt-4 space-y-3">
                        <label className="flex items-center justify-between">
                            <span className="text-sm font-medium text-ink">Notifications</span>
                            <button onClick={() => updatePref('notifications', !prefs.notifications)}
                                className={`w-11 h-6 rounded-full transition-colors relative
                  ${prefs.notifications ? 'bg-teal' : 'bg-cream-dark'}`}>
                                <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-transform
                  ${prefs.notifications ? 'translate-x-5.5' : 'translate-x-0.5'}`}
                                    style={{ transform: prefs.notifications ? 'translateX(22px)' : 'translateX(2px)' }} />
                            </button>
                        </label>
                        <label className="flex items-center justify-between">
                            <span className="text-sm font-medium text-ink">Sound</span>
                            <button onClick={() => updatePref('sound', !prefs.sound)}
                                className={`w-11 h-6 rounded-full transition-colors relative
                  ${prefs.sound ? 'bg-teal' : 'bg-cream-dark'}`}>
                                <div className={`w-5 h-5 bg-white rounded-full shadow absolute top-0.5 transition-transform`}
                                    style={{ transform: prefs.sound ? 'translateX(22px)' : 'translateX(2px)' }} />
                            </button>
                        </label>
                    </div>
                </section>

                {/* Google Calendar Integration */}
                <GoogleSyncSettings />

                {/* Bridge Connection */}
                <section className="card p-5">
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
                        {bridge?.status === 'ok' ? <Wifi size={14} className="text-teal" /> : <WifiOff size={14} />} Mac Bridge
                    </h2>
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-ink">Status</span>
                            <span className={`text-xs font-bold px-2 py-1 rounded-full
                ${bridge?.status === 'ok' ? 'bg-teal/10 text-teal' : 'bg-coral/10 text-coral'}`}>
                                {bridge?.status === 'ok' ? '● Connected' : '● Offline'}
                            </span>
                        </div>
                        {bridge?.status === 'ok' && (
                            <>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-ink">OpenClaw</span>
                                    <span className="text-xs font-medium text-muted">
                                        {bridge.openclaw_available ? '✅ Available' : '❌ Not found'}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-ink">Test Mode</span>
                                    <span className="text-xs font-medium text-muted">
                                        {bridge.test_mode ? '🔒 Enabled (safe)' : '⚠️ Disabled (live)'}
                                    </span>
                                </div>
                                {bridge.latency && (
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm text-ink">Latency</span>
                                        <span className="text-xs font-mono text-muted">{bridge.latency}ms</span>
                                    </div>
                                )}
                            </>
                        )}
                        <button onClick={testBridge}
                            className="h-9 px-4 rounded-btn bg-cream-dark text-ink text-sm font-semibold
                         hover:bg-cream-dark/80 active:scale-95 transition-all w-full">
                            Test Connection
                        </button>
                    </div>
                </section>

                {/* Data Management */}
                <section className="card p-5">
                    <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
                        <Database size={14} /> Data Management
                    </h2>
                    <p className="text-xs text-muted mb-3">
                        All data is stored in your browser's IndexedDB. Clearing will remove all tasks, habits, and sessions.
                    </p>
                    <button onClick={clearAllData}
                        className="h-9 px-4 rounded-btn bg-coral/10 text-coral text-sm font-semibold
                       hover:bg-coral/20 active:scale-95 transition-all flex items-center gap-2">
                        <Trash2 size={14} /> Clear All Local Data
                    </button>
                </section>

                {/* Version Info */}
                <div className="text-center py-4">
                    <p className="text-xs text-muted">Scholar OS v0.1.0 · Built with ❤️ for students</p>
                    <p className="text-[10px] text-muted/50 mt-1">Local-first · Privacy-first · Free forever</p>
                </div>
            </div>
        </div>
    );
}
