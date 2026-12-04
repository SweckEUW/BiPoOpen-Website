import { computed, ref } from 'vue';
import { devState } from '@/util/featureFlags';

// BiPo Wrapped: Jahresrueckblick als Folien (wie Spotify Wrapped) unter /Wrapped (immer erreichbar).
// Ab WRAPPED_START gibt es den Knopf auf der Startseite fuer alle, zur selben Zeit kommt der Push
// (.github/workflows/wrapped-push.yml, SEND_AT dort gleich halten).
// Folien: _Wrapped.vue (Reihenfolge) und slides/ (Design: Bereich "BiPo Wrapped", WP-01 bis WP-11).
export const WRAPPED_YEAR = 2026;
export const WRAPPED_PATH = '/Wrapped';
export const WRAPPED_START = new Date('2026-12-04T18:00:00+01:00').getTime();

// BiPo-Open-Logo (Becher) fuer Kopfzeile und Bilder zum Teilen
export const WRAPPED_LOGO = '/favicon.png';

// Uhrzeit nur fuer den Freischalt-Zeitpunkt: wer die Seite offen hat, sieht den Knopf ab WRAPPED_START ohne Neuladen
const now = ref(Date.now());
const untilStart = WRAPPED_START - now.value;
if (untilStart > 0 && untilStart < 2 ** 31 - 1) setTimeout(() => { now.value = Date.now(); }, untilStart + 500);

// Im Entwicklermodus (/Entwickler) schon vor dem Start
export const isWrappedOpen = computed(() => now.value >= WRAPPED_START || devState.enabled);

// Schon angesehen? Dann sagt der Knopf "Nochmal ansehen"
const SEEN_KEY = `bp-wrapped-${WRAPPED_YEAR}-seen`;
const readSeen = () => {
    try { return localStorage.getItem(SEEN_KEY) === '1'; } catch { return false; }
};
export const wrappedSeen = ref(readSeen());
export const markWrappedSeen = () => {
    wrappedSeen.value = true;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* privater Modus */ }
};
