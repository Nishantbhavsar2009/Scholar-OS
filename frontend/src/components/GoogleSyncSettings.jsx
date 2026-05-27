import { useState, useEffect } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { Calendar as CalendarIcon, RefreshCw, LogOut, Check } from 'lucide-react';
import { toast } from 'sonner';
import { getSyncConfig, updateSyncConfig } from '@/lib/syncService';
import * as gapi from '@/lib/googleCalendar';

export default function GoogleSyncSettings() {
    const [config, setConfig] = useState(null);
    const [calendars, setCalendars] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadConfig();
    }, []);

    async function loadConfig() {
        try {
            const conf = await getSyncConfig();
            setConfig(conf);
            if (conf.googleConnected && conf.token) {
                // Fetch calendars if we have a token
                try {
                    const cals = await gapi.getCalendars(conf.token);
                    setCalendars(cals);
                } catch (err) {
                    if (err.message.includes('401')) {
                        // Token expired
                        toast.error('Google session expired. Please reconnect.');
                        handleDisconnect();
                    }
                }
            }
        } catch (err) {
            console.error('Failed to load sync config', err);
        } finally {
            setLoading(false);
        }
    }

    const login = useGoogleLogin({
        scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly',
        onSuccess: async (tokenResponse) => {
            const token = tokenResponse.access_token;
            try {
                const cals = await gapi.getCalendars(token);
                setCalendars(cals);
                const updates = {
                    googleConnected: true,
                    token,
                    // Default to primary calendar if available
                    calendarIds: [cals.find(c => c.primary)?.id || cals[0]?.id].filter(Boolean)
                };
                await updateSyncConfig(updates);
                setConfig({ ...config, ...updates });
                toast.success('Connected to Google Calendar');
            } catch (err) {
                toast.error('Failed to fetch calendars: ' + err.message);
            }
        },
        onError: (error) => {
            toast.error('Google login failed');
            console.error('Login Failed:', error);
        }
    });

    async function handleDisconnect() {
        await updateSyncConfig({
            googleConnected: false,
            token: null,
            calendarIds: []
        });
        setConfig(prev => ({ ...prev, googleConnected: false, token: null, calendarIds: [] }));
        setCalendars([]);
        toast.info('Disconnected from Google Calendar');
    }

    async function toggleSyncMode(mode) {
        await updateSyncConfig({ syncMode: mode });
        setConfig(prev => ({ ...prev, syncMode: mode }));
        toast.success(`Sync mode set to ${mode}`);
    }

    async function toggleCalendar(id) {
        let current = config.calendarIds || [];
        if (current.includes(id)) {
            current = current.filter(c => c !== id);
        } else {
            current = [...current, id];
        }
        await updateSyncConfig({ calendarIds: current });
        setConfig(prev => ({ ...prev, calendarIds: current }));
    }

    if (loading || !config) return <div className="p-4"><RefreshCw className="animate-spin text-muted" size={20} /></div>;

    return (
        <section className="card p-5">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-muted mb-4 flex items-center gap-2">
                <CalendarIcon size={14} /> Google Calendar Sync
            </h2>

            {!config.googleConnected ? (
                <div className="space-y-3">
                    <p className="text-xs text-muted mb-3">
                        Connect your Google account to sync events between Scholar OS and Google Calendar.
                        We only request permissions to manage your calendar events.
                    </p>
                    <button onClick={() => login()}
                        className="h-9 px-4 rounded-btn bg-ink text-cream text-sm font-semibold
                                   hover:bg-ink/90 active:scale-95 transition-all w-full flex items-center justify-center gap-2">
                        Connect Google Account
                    </button>
                </div>
            ) : (
                <div className="space-y-5">
                    {/* Status & Disconnect */}
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-teal flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-teal animate-pulse" /> Connected
                        </span>
                        <button onClick={handleDisconnect}
                            className="text-xs text-coral hover:text-coral/80 font-semibold flex items-center gap-1">
                            <LogOut size={12} /> Disconnect
                        </button>
                    </div>

                    {/* Sync Mode */}
                    <div>
                        <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-2">Sync Mode</label>
                        <div className="flex bg-cream-light border border-border rounded-lg p-1">
                            {['outbound', 'inbound', 'twoway'].map(mode => (
                                <button key={mode}
                                    onClick={() => toggleSyncMode(mode)}
                                    className={`flex-1 py-1.5 rounded-md text-xs font-semibold capitalize transition-all
                                        ${config.syncMode === mode ? 'bg-teal text-white shadow-sm' : 'text-muted hover:text-ink'}`}>
                                    {mode === 'twoway' ? '2-Way' : mode}
                                </button>
                            ))}
                        </div>
                        <p className="text-[10px] text-muted mt-2 leading-relaxed">
                            {config.syncMode === 'outbound' && 'Only pushes Scholar OS events to Google Calendar.'}
                            {config.syncMode === 'inbound' && 'Only pulls Google Calendar events into Scholar OS.'}
                            {config.syncMode === 'twoway' && 'Syncs events both ways (Experimental).'}
                        </p>
                    </div>

                    {/* Calendar Selection */}
                    {calendars.length > 0 && (
                        <div>
                            <label className="text-xs font-semibold text-muted uppercase tracking-widest block mb-2">Synced Calendars</label>
                            <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                {calendars.map(cal => {
                                    const isSelected = (config.calendarIds || []).includes(cal.id);
                                    return (
                                        <button key={cal.id}
                                            onClick={() => toggleCalendar(cal.id)}
                                            className={`w-full flex items-center justify-between p-2 rounded-lg border text-left transition-colors
                                                ${isSelected ? 'border-teal bg-teal/5' : 'border-border bg-cream-light hover:border-teal/30'}`}>
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: cal.backgroundColor || '#ccc' }} />
                                                <span className="text-sm text-ink truncate font-medium">{cal.summary}</span>
                                            </div>
                                            {isSelected && <Check size={14} className="text-teal flex-shrink-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Sync Info */}
                    {config.lastSyncAt && (
                        <p className="text-[10px] text-muted text-center pt-2 border-t border-border">
                            Last synced: {new Date(config.lastSyncAt).toLocaleString()}
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}
