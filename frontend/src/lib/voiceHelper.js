/**
 * voiceHelper.js — Browser-native Voice Capture
 *
 * Thin wrapper around SpeechRecognition / webkitSpeechRecognition.
 * No state management — React components handle state.
 * Privacy-first: no audio upload, no cloud APIs.
 */

/**
 * Check if the browser supports speech recognition.
 * @returns {boolean}
 */
export function isVoiceSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * Create a managed voice capture session.
 *
 * @param {Object} callbacks
 * @param {(text: string) => void} callbacks.onInterim — called with live interim transcript
 * @param {(text: string) => void} callbacks.onFinal — called when recognition ends with final transcript
 * @param {(error: string) => void} callbacks.onError — called on error
 * @param {Object} [options]
 * @param {string} [options.lang='en-US'] — recognition language
 * @param {boolean} [options.continuous=true] — keep listening until explicitly stopped
 * @returns {{ start: () => void, stop: () => void, cancel: () => void, isActive: () => boolean }}
 */
export function createVoiceSession({ onInterim, onFinal, onError }, options = {}) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        return {
            start: () => onError?.('Speech recognition is not supported in this browser. Try Chrome or Safari.'),
            stop: () => {},
            cancel: () => {},
            isActive: () => false,
        };
    }

    const recognition = new SpeechRecognition();
    recognition.lang = options.lang || 'en-US';
    recognition.continuous = options.continuous ?? true;
    recognition.interimResults = true;

    let finalTranscript = '';
    let active = false;
    let cancelled = false;

    recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            if (result.isFinal) {
                finalTranscript += result[0].transcript + ' ';
            } else {
                interim += result[0].transcript;
            }
        }
        onInterim?.(finalTranscript + interim);
    };

    recognition.onerror = (event) => {
        console.error('[VoiceHelper] Recognition error:', event.error);
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
            onError?.(event.error);
        }
        active = false;
    };

    recognition.onend = () => {
        active = false;
        if (!cancelled && finalTranscript.trim()) {
            onFinal?.(finalTranscript.trim());
        }
    };

    return {
        start() {
            finalTranscript = '';
            cancelled = false;
            active = true;
            try {
                recognition.start();
            } catch (err) {
                // Already started
                active = false;
                onError?.(err.message);
            }
        },
        stop() {
            if (active) recognition.stop();
        },
        cancel() {
            cancelled = true;
            if (active) recognition.abort();
            active = false;
        },
        isActive() {
            return active;
        },
    };
}
