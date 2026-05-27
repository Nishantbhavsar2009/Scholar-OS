/**
 * Google Calendar API Wrapper
 * 
 * Provides simple fetch-based functions to interact with the Google Calendar API.
 * Uses the access token retrieved via @react-oauth/google.
 */

const BASE_URL = 'https://www.googleapis.com/calendar/v3';

async function fetchWithToken(endpoint, token, options = {}) {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...options.headers,
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
        },
    });

    if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `Google API Error: ${res.status}`);
    }

    // handle 204 No Content
    if (res.status === 204) {
        return null;
    }

    return res.json();
}

/**
 * Fetch all calendars the user has read access to.
 */
export async function getCalendars(token) {
    const data = await fetchWithToken('/users/me/calendarList', token);
    return data.items || [];
}

/**
 * Get events from a specific calendar within a time range.
 */
export async function getEvents(token, calendarId, timeMin, timeMax) {
    const query = new URLSearchParams({
        timeMin: new Date(timeMin).toISOString(),
        timeMax: new Date(timeMax).toISOString(),
        singleEvents: 'true',
        orderBy: 'startTime',
    });
    
    // Using encodeURIComponent for calendarId since it might contain @ symbols
    const data = await fetchWithToken(`/calendars/${encodeURIComponent(calendarId)}/events?${query.toString()}`, token);
    return data.items || [];
}

/**
 * Create a new event on a specific calendar.
 * @param {Object} event - The Google Calendar Event object
 */
export async function createEvent(token, calendarId, event) {
    return await fetchWithToken(`/calendars/${encodeURIComponent(calendarId)}/events`, token, {
        method: 'POST',
        body: JSON.stringify(event),
    });
}

/**
 * Update an existing event on a specific calendar.
 */
export async function updateEvent(token, calendarId, eventId, event) {
    return await fetchWithToken(`/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, token, {
        method: 'PUT', // or PATCH
        body: JSON.stringify(event),
    });
}

/**
 * Delete an event from a specific calendar.
 */
export async function deleteEvent(token, calendarId, eventId) {
    return await fetchWithToken(`/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`, token, {
        method: 'DELETE',
    });
}
