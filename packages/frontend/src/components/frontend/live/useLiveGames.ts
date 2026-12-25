import { onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { listLiveGames, type LiveGame } from '@/components/frontend/biPoKnecht/knechtLive';

// Laufende Knecht-Spiele. Mehrere Komponenten (Live-Ticker, Karte) teilen sich eine Abfrage.
const POLL_MS = 8000;

const games = shallowRef<LiveGame[]>([]);
let users = 0;
let timer: ReturnType<typeof setInterval> | null = null;

// Erst ab dem Anwurf: ein Spiel, das noch bei Becherfarben und "Wer fängt an?" steht (oder dort verlassen wurde), laeuft nicht
const load = async () => { games.value = (await listLiveGames()).filter(game => game.startTeamIndex !== null); };

// Nur abfragen, solange die Seite sichtbar ist
const loadIfVisible = () => { if (document.visibilityState === 'visible') load(); };

// isEnabled false (Feature aus): fragt nichts ab
export const useLiveGames = (isEnabled = true) => {
    if (isEnabled) {
        onMounted(() => {
            if (users++) return;
            load();
            timer = setInterval(loadIfVisible, POLL_MS);
            document.addEventListener('visibilitychange', loadIfVisible);
        });
        onBeforeUnmount(() => {
            if (--users) return;
            if (timer) clearInterval(timer);
            document.removeEventListener('visibilitychange', loadIfVisible);
        });
    }
    return { games };
};
