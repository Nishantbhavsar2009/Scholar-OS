/**
 * smartParser.js — Unified Smart Capture Parser
 *
 * Single parsing engine used by every task-entry point:
 *   Quick Capture, New Task modal, Tasks page form, voice input.
 *
 * parseSmartTaskInput(text, subjectList?) → { tasks: ParsedTask[], raw: string }
 *
 * Local-only, no cloud APIs.
 */

// ─── Default Subject List ──────────────────────────────────────────────────────
const DEFAULT_SUBJECTS = [
    'Physics', 'Chemistry', 'Math', 'Maths', 'Biology',
    'English', 'Hindi', 'History', 'Geography', 'Economics',
    'Computer Science', 'CS', 'Coding', 'SAT Prep', 'SAT',
    'Psychology', 'Sociology', 'Political Science',
];

// ─── Regex Constants ───────────────────────────────────────────────────────────

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const PRIORITY_HIGH = /\b(urgent|asap|critical|high\s*priority|important)\b/i;
const PRIORITY_LOW  = /\b(low\s*priority|whenever|someday|not\s*urgent)\b/i;

const TAG_PATTERN   = /[#@](\w+)/g;

const CHAPTER_PATTERN = /\bch(?:apter)?[\s.-]*(\d+)(?:\s*[-–to]+\s*(\d+))?\b/i;

// Time patterns — must be tested before date to prevent partial matches
const TIME_RANGE_PATTERN = /\b(\d{1,2})(?::(\d{2}))?\s*(?:am|pm)?\s*(?:to|-|–)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
const SINGLE_TIME_PATTERN = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
const MILITARY_TIME_PATTERN = /\b(\d{2}):(\d{2})\b/;

// Relative date keywords
const RELATIVE_DATE_PATTERNS = [
    { regex: /\btonight\b/i, resolve: () => { const d = new Date(); d.setHours(21, 0, 0, 0); return d; } },
    { regex: /\btoday\b/i, resolve: () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; } },
    { regex: /\btomorrow\b/i, resolve: () => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(12, 0, 0, 0); return d; } },
    { regex: /\bday\s+after\s+tomorrow\b/i, resolve: () => { const d = new Date(); d.setDate(d.getDate() + 2); d.setHours(12, 0, 0, 0); return d; } },
];

// "next monday", "this friday"
const NEXT_DAY_PATTERN = /\b(next|this)\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i;
// plain weekday "friday", "tuesday"
const PLAIN_WEEKDAY_PATTERN = /\b(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i;

// Prefix commands to strip
const PREFIX_PATTERN = /^\s*(add\s+tasks?|create\s+tasks?|new\s+tasks?|add|create)\s*[:.]?\s*/i;

// ─── Helpers ───────────────────────────────────────────────────────────────────

/** Get the next occurrence of a weekday (0=Sun, 6=Sat). If today, returns next week. */
function nextWeekday(dayIndex) {
    const now = new Date();
    const currentDay = now.getDay();
    let diff = dayIndex - currentDay;
    if (diff <= 0) diff += 7;
    const result = new Date(now);
    result.setDate(now.getDate() + diff);
    result.setHours(12, 0, 0, 0);
    return result;
}

/** Parse "6pm" or "18:00" into { hours, minutes } */
function parseTimeString(hourStr, minuteStr, meridiem) {
    let hours = parseInt(hourStr, 10);
    const minutes = minuteStr ? parseInt(minuteStr, 10) : 0;
    if (meridiem) {
        const m = meridiem.toLowerCase();
        if (m === 'pm' && hours < 12) hours += 12;
        if (m === 'am' && hours === 12) hours = 0;
    }
    return { hours, minutes };
}

/** Apply {hours, minutes} to a Date and return ISO string */
function applyTime(date, hours, minutes) {
    const d = new Date(date);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
}

// ─── Fragment Splitting ────────────────────────────────────────────────────────

/**
 * Split input into individual task fragments.
 * Protects time ranges like "8-10pm" from being split on the dash/comma.
 */
export function splitIntoFragments(text) {
    // Protect time ranges by replacing them with placeholders
    const placeholders = [];
    let protected_ = text;

    // Protect "8 to 10pm" / "8-10pm" / "18:00-20:00"
    protected_ = protected_.replace(
        /\b\d{1,2}(?::\d{2})?\s*(?:am|pm)?\s*(?:to|-|–)\s*\d{1,2}(?::\d{2})?\s*(?:am|pm)?\b/gi,
        (match) => {
            const idx = placeholders.length;
            placeholders.push(match);
            return `__TIME_RANGE_${idx}__`;
        }
    );

    // Protect military times "18:00"
    protected_ = protected_.replace(
        /\b\d{2}:\d{2}\b/g,
        (match) => {
            const idx = placeholders.length;
            placeholders.push(match);
            return `__TIME_RANGE_${idx}__`;
        }
    );

    // Split on: newline, semicolon, comma, " and ", " then ", " also "
    const fragments = protected_
        .split(/\n|;|,|\band\b|\bthen\b|\balso\b/i)
        .map(s => s.trim())
        .filter(s => s.length > 2);

    // Restore placeholders
    return fragments.map(frag => {
        let restored = frag;
        placeholders.forEach((original, idx) => {
            restored = restored.replace(`__TIME_RANGE_${idx}__`, original);
        });
        return restored;
    });
}

// ─── Single Fragment Parser ────────────────────────────────────────────────────

/**
 * Parse a single task text fragment into a structured object.
 * @param {string} raw — one task fragment
 * @param {string[]} subjects — list of known subject names
 * @returns {ParsedTask}
 */
export function parseSingleTask(raw, subjects = DEFAULT_SUBJECTS) {
    let remaining = raw.trim();
    const result = {
        title: '',
        subject: null,
        chapter: null,
        dueDate: null,   // ISO string
        endDate: null,    // ISO string (for time ranges)
        priority: 'medium',
        tags: [],
        rawFragment: raw.trim(),
        confidence: 'high',
    };

    // 1. Priority
    if (PRIORITY_HIGH.test(remaining)) {
        result.priority = 'high';
        remaining = remaining.replace(PRIORITY_HIGH, '').trim();
    } else if (PRIORITY_LOW.test(remaining)) {
        result.priority = 'low';
        remaining = remaining.replace(PRIORITY_LOW, '').trim();
    }

    // 2. Tags (#word, @word)
    let tagMatch;
    while ((tagMatch = TAG_PATTERN.exec(remaining)) !== null) {
        result.tags.push(tagMatch[1].toLowerCase());
    }
    remaining = remaining.replace(TAG_PATTERN, '').trim();

    // 3. Chapter
    const chapMatch = remaining.match(CHAPTER_PATTERN);
    if (chapMatch) {
        result.chapter = chapMatch[2]
            ? `${chapMatch[1]}-${chapMatch[2]}`
            : chapMatch[1];
        remaining = remaining.replace(CHAPTER_PATTERN, '').trim();
    }

    // 4. Subject — match against known list (longest match first)
    const sortedSubjects = [...subjects].sort((a, b) => b.length - a.length);
    for (const subj of sortedSubjects) {
        const regex = new RegExp(`\\b${subj.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
        if (regex.test(remaining)) {
            result.subject = subj;
            // Normalize aliases
            if (/^maths$/i.test(subj)) result.subject = 'Math';
            if (/^cs$/i.test(subj)) result.subject = 'Computer Science';
            if (/^sat$/i.test(subj)) result.subject = 'SAT Prep';
            remaining = remaining.replace(regex, '').trim();
            break;
        }
    }

    // 5. Time range (must check before single time)
    let baseDate = null;
    const rangeMatch = remaining.match(TIME_RANGE_PATTERN);
    if (rangeMatch) {
        const startT = parseTimeString(rangeMatch[1], rangeMatch[2], rangeMatch[5]);
        const endT = parseTimeString(rangeMatch[3], rangeMatch[4], rangeMatch[5]);
        // We'll apply these after we know the date
        result._startTime = startT;
        result._endTime = endT;
        remaining = remaining.replace(TIME_RANGE_PATTERN, '').trim();
    } else {
        // Single time
        const singleMatch = remaining.match(SINGLE_TIME_PATTERN);
        if (singleMatch) {
            result._startTime = parseTimeString(singleMatch[1], singleMatch[2], singleMatch[3]);
            remaining = remaining.replace(SINGLE_TIME_PATTERN, '').trim();
        } else {
            const milMatch = remaining.match(MILITARY_TIME_PATTERN);
            if (milMatch) {
                result._startTime = { hours: parseInt(milMatch[1], 10), minutes: parseInt(milMatch[2], 10) };
                remaining = remaining.replace(MILITARY_TIME_PATTERN, '').trim();
            }
        }
    }

    // 6. Dates — relative then weekday
    for (const { regex, resolve } of RELATIVE_DATE_PATTERNS) {
        if (regex.test(remaining)) {
            baseDate = resolve();
            remaining = remaining.replace(regex, '').trim();
            break;
        }
    }

    if (!baseDate) {
        const nextDayMatch = remaining.match(NEXT_DAY_PATTERN);
        if (nextDayMatch) {
            const dayIdx = WEEKDAYS.indexOf(nextDayMatch[2].toLowerCase());
            if (dayIdx >= 0) {
                baseDate = nextWeekday(dayIdx);
                remaining = remaining.replace(NEXT_DAY_PATTERN, '').trim();
            }
        }
    }

    if (!baseDate) {
        const plainMatch = remaining.match(PLAIN_WEEKDAY_PATTERN);
        if (plainMatch) {
            const dayIdx = WEEKDAYS.indexOf(plainMatch[1].toLowerCase());
            if (dayIdx >= 0) {
                baseDate = nextWeekday(dayIdx);
                remaining = remaining.replace(PLAIN_WEEKDAY_PATTERN, '').trim();
            }
        }
    }

    // 7. Apply time to date
    if (baseDate) {
        if (result._startTime) {
            result.dueDate = applyTime(baseDate, result._startTime.hours, result._startTime.minutes);
        } else {
            result.dueDate = baseDate.toISOString();
        }
        if (result._endTime && baseDate) {
            result.endDate = applyTime(baseDate, result._endTime.hours, result._endTime.minutes);
        }
    } else if (result._startTime) {
        // Time but no explicit date → assume today
        const today = new Date();
        result.dueDate = applyTime(today, result._startTime.hours, result._startTime.minutes);
        if (result._endTime) {
            result.endDate = applyTime(today, result._endTime.hours, result._endTime.minutes);
        }
        result.confidence = 'low'; // ambiguous — no explicit date
    }

    // Clean up internal fields
    delete result._startTime;
    delete result._endTime;

    // 8. Title — whatever remains, cleaned up
    remaining = remaining
        .replace(/\bon\b/i, '')        // leftover "on" from "on tuesday"
        .replace(/\bat\b/i, '')        // leftover "at" from "at 6pm"
        .replace(/\bfrom\b/i, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

    if (remaining) {
        result.title = remaining.charAt(0).toUpperCase() + remaining.slice(1);
    } else {
        // Construct from subject + chapter
        const parts = [];
        if (result.subject) parts.push(result.subject);
        if (result.chapter) parts.push(`Ch. ${result.chapter}`);
        result.title = parts.join(' ') || 'Untitled task';
    }

    return result;
}

// ─── Main Entry Point ──────────────────────────────────────────────────────────

/**
 * Parse one or more tasks from free-form text input.
 *
 * @param {string} text — raw user input (typed or transcribed)
 * @param {string[]} [subjectList] — optional custom subject list
 * @returns {{ tasks: ParsedTask[], raw: string }}
 */
export function parseSmartTaskInput(text, subjectList) {
    if (!text || !text.trim()) return { tasks: [], raw: text };

    // Strip prefix commands
    let cleaned = text.replace(PREFIX_PATTERN, '').trim();

    const fragments = splitIntoFragments(cleaned);

    const tasks = fragments
        .map(f => parseSingleTask(f, subjectList))
        .filter(t => t.title || t.subject);

    return { tasks, raw: text };
}

export default parseSmartTaskInput;
