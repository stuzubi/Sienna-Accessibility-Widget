/**
 * Utility for handling browser speech synthesis.
 */
import { userSettings } from "@/globals/userSettings";
import { pluginConfig } from "@/globals/pluginConfig";

export interface PrivateSpeechOptions {
    lang?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (error: any) => void;
}

const VOICE_LOAD_TIMEOUT_MS = 1000;

let speechRequest = 0;

/**
 * The language picked in the widget's menu, falling back to the configured and the page language.
 */
export function getSpeechLanguage(): string {
    return userSettings.lang || pluginConfig.lang || document.documentElement?.lang || "en";
}

/**
 * Chrome fills getVoices() asynchronously: it is empty until the first "voiceschanged" event.
 */
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
    const voices = speechSynthesis.getVoices();
    if (voices.length) return Promise.resolve(voices);

    return new Promise((resolve) => {
        const done = () => {
            speechSynthesis.removeEventListener("voiceschanged", done);
            resolve(speechSynthesis.getVoices());
        };
        speechSynthesis.addEventListener("voiceschanged", done);
        setTimeout(done, VOICE_LOAD_TIMEOUT_MS);
    });
}

function normalizeLang(lang: string): string {
    return lang.replace("_", "-").toLowerCase();
}

/**
 * Best installed voice for a language: an exact match ("de-at") first, then any voice of the base
 * language ("de-de" for "de"), preferring the system default and local voices. Undefined when none is
 * installed, so the browser chooses from utterance.lang instead of reading in another language.
 */
export function pickVoice(voices: SpeechSynthesisVoice[], lang: string): SpeechSynthesisVoice | undefined {
    const wanted = normalizeLang(lang);
    const base = wanted.split("-")[0];

    const rank = (voice: SpeechSynthesisVoice) => {
        const voiceLang = normalizeLang(voice.lang);
        if (voiceLang === wanted) return 0;
        if (voiceLang === base || voiceLang.startsWith(`${base}-`)) return 1;
        return -1;
    };

    return voices
        .filter((voice) => rank(voice) >= 0)
        .sort((a, b) =>
            rank(a) - rank(b) ||
            Number(b.default) - Number(a.default) ||
            Number(b.localService) - Number(a.localService)
        )[0];
}

/**
 * Speaks the provided text using the browser's SpeechSynthesis API, in the widget's language unless
 * options.lang says otherwise.
 */
export function speak(text: string, options: PrivateSpeechOptions = {}) {
    if (!('speechSynthesis' in window)) {
        console.error('Accessibility widget: SpeechSynthesis not supported.');
        return;
    }

    const request = ++speechRequest;

    if (speechSynthesis.speaking || speechSynthesis.pending) {
        speechSynthesis.cancel();
    }

    if (!text) return;

    const { lang = getSpeechLanguage(), onStart, onEnd, onError } = options;

    loadVoices().then((voices) => {
        // A newer speak() or stopSpeaking() call came in while the voices were loading.
        if (request !== speechRequest) return;

        const utterance = new SpeechSynthesisUtterance(text);
        const voice = pickVoice(voices, lang);

        utterance.lang = voice?.lang ?? lang;
        if (voice) utterance.voice = voice;

        if (onStart) utterance.onstart = onStart;
        if (onEnd) utterance.onend = onEnd;
        if (onError) utterance.onerror = onError;

        speechSynthesis.speak(utterance);
    });
}

/**
 * Cancels any ongoing speech.
 */
export function stopSpeaking() {
    speechRequest++;
    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
    }
}
