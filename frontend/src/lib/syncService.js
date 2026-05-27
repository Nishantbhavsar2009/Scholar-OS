/**
 * Sync Service for Google Calendar integration
 * Maps local events to Google Events and orchestrates inbound/outbound syncs.
 */
import { db } from './db';
import * as gapi from './googleCalendar';

export async function getSyncConfig() {
    let config = await db.googleSyncConfig.get(1);
    if (!config) {
        config = { id: 1, googleConnected: false, syncMode: 'outbound', lastSyncAt: null, token: null, calendarIds: [] };
        await db.googleSyncConfig.put(config);
    }
    return config;
}

export async function updateSyncConfig(updates) {
    await db.googleSyncConfig.update(1, updates);
}

// ----------------------------------------------------------------------------
// MAPPING: Local <--> Google
// ----------------------------------------------------------------------------

function localToGoogleParams(localEvent) {
    const isAllDay = localEvent.startISO.length <= 10; // 'YYYY-MM-DD'
    const payload = {
        summary: localEvent.title,
        description: `Synced from Scholar OS\n\nLocal ID: ${localEvent.id}`
    };

    if (isAllDay) {
        payload.start = { date: localEvent.startISO.substring(0, 10) };
        payload.end = { date: localEvent.endISO.substring(0, 10) }; // In Google, all-day end is exclusive
    } else {
        payload.start = { dateTime: localEvent.startISO };
        payload.end = { dateTime: localEvent.endISO };
    }

    return payload;
}

function googleToLocalParams(googleEvent, calendarId) {
    const isAllDay = !!googleEvent.start.date;
    const startISO = isAllDay ? googleEvent.start.date : googleEvent.start.dateTime;
    const endISO = isAllDay ? googleEvent.end.date : googleEvent.end.dateTime;

    return {
        title: googleEvent.summary || '(No Title)',
        startISO,
        endISO,
        source: 'google',
        googleEventId: googleEvent.id,
        googleCalendarId: calendarId,
        syncState: 'synced',
        conflictState: 'none',
        updatedAt: googleEvent.updated || new Date().toISOString()
    };
}

// ----------------------------------------------------------------------------
// INBOUND SYNC
// ----------------------------------------------------------------------------

export async function syncInbound(token, config) {
    if (!config.calendarIds || config.calendarIds.length === 0) return 0;
    
    const now = new Date();
    const timeMin = new Date(now); timeMin.setDate(now.getDate() - 30);
    const timeMax = new Date(now); timeMax.setMonth(now.getMonth() + 6);
    
    let importedCount = 0;

    for (const calId of config.calendarIds) {
        try {
            const googleEvents = await gapi.getEvents(token, calId, timeMin, timeMax);
            
            for (const ge of googleEvents) {
                // Ignore cancelled events
                if (ge.status === 'cancelled') {
                    const existing = await db.calendarEvents.where('googleEventId').equals(ge.id).first();
                    if (existing) {
                        await db.calendarEvents.delete(existing.id);
                        importedCount++;
                    }
                    continue;
                }

                const localParams = googleToLocalParams(ge, calId);
                const existing = await db.calendarEvents.where('googleEventId').equals(ge.id).first();

                if (existing) {
                    if (existing.conflictState === 'conflict') continue; // Don't overwrite conflicts silently
                    if (existing.syncState === 'pending_push') continue; // Don't overwrite local pending changes

                    await db.calendarEvents.update(existing.id, {
                        ...localParams,
                        id: existing.id // preserve local ID
                    });
                    importedCount++;
                } else {
                    // Create new
                    await db.calendarEvents.add(localParams);
                    importedCount++;
                }
            }
        } catch (err) {
            console.error(`Inbound sync failed for calendar ${calId}`, err);
        }
    }
    
    await updateSyncConfig({ lastSyncAt: new Date().toISOString() });
    return importedCount;
}

// ----------------------------------------------------------------------------
// OUTBOUND SYNC
// ----------------------------------------------------------------------------

export async function previewOutbound() {
    // Return a list of local events that need pushing
    const pendingPush = await db.calendarEvents.where('syncState').equals('pending_push').toArray();
    const pendingDelete = await db.calendarEvents.where('syncState').equals('pending_delete').toArray();

    return {
        push: pendingPush,
        delete: pendingDelete,
        total: pendingPush.length + pendingDelete.length
    };
}

export async function executeOutbound(token, config, targetCalendarId) {
    if (!targetCalendarId) throw new Error("Target Google Calendar ID is required for outbound sync");
    
    let successCount = 0;
    let failCount = 0;

    const pendingPush = await db.calendarEvents.where('syncState').equals('pending_push').toArray();
    
    for (const localEvent of pendingPush) {
        try {
            const payload = localToGoogleParams(localEvent);
            if (localEvent.googleEventId) {
                // Update
                const calId = localEvent.googleCalendarId || targetCalendarId;
                const result = await gapi.updateEvent(token, calId, localEvent.googleEventId, payload);
                await db.calendarEvents.update(localEvent.id, {
                    syncState: 'synced',
                    googleEventId: result.id,
                    updatedAt: new Date().toISOString()
                });
            } else {
                // Create
                const result = await gapi.createEvent(token, targetCalendarId, payload);
                await db.calendarEvents.update(localEvent.id, {
                    syncState: 'synced',
                    googleEventId: result.id,
                    googleCalendarId: targetCalendarId,
                    updatedAt: new Date().toISOString()
                });
            }
            successCount++;
        } catch (err) {
            console.error(`Outbound sync failed for event ${localEvent.id}`, err);
            failCount++;
        }
    }

    const pendingDelete = await db.calendarEvents.where('syncState').equals('pending_delete').toArray();
    for (const localEvent of pendingDelete) {
        try {
            if (localEvent.googleEventId) {
                const calId = localEvent.googleCalendarId || targetCalendarId;
                await gapi.deleteEvent(token, calId, localEvent.googleEventId);
            }
            // Finally delete it locally
            await db.calendarEvents.delete(localEvent.id);
            successCount++;
        } catch (err) {
            console.error(`Outbound delete failed for event ${localEvent.id}`, err);
            failCount++;
        }
    }

    await updateSyncConfig({ lastSyncAt: new Date().toISOString() });
    return { successCount, failCount };
}

// ----------------------------------------------------------------------------
// AUTO SYNC TRIGGER
// ----------------------------------------------------------------------------

export async function autoSyncOutbound() {
    const config = await getSyncConfig();
    if (!config.googleConnected || !config.token) return;
    if (config.syncMode !== 'outbound' && config.syncMode !== 'twoway') return;
    if (!config.calendarIds || config.calendarIds.length === 0) return;
    
    // Auto-execute outbound sync to the first configured calendar
    try {
        await executeOutbound(config.token, config, config.calendarIds[0]);
    } catch (err) {
        console.warn('Auto sync outbound failed', err);
    }
}
