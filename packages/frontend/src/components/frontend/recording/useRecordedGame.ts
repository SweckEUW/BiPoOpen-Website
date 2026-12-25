import { onBeforeUnmount, shallowRef, ref } from 'vue';
import { getLiveGame, waitForLiveGame, type LiveGame } from '../biPoKnecht/knechtLive';

// Verfolgt das gefilmte Live-Spiel, nur lesend. Anders als der Live-Ticker auch im Hintergrund weiter,
// damit kein Wurf fehlt.
const POLL_MS = 1500;
const WAIT_MS = 7000;
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export const useRecordedGame = (onUpdate: (game: LiveGame, seenAt: number) => void) => {
    const game = shallowRef<LiveGame | null>(null);
    const notFound = ref(false);
    const offline = ref(false);
    let run = 0;

    const accept = (next: LiveGame) => {
        offline.value = false;
        if (game.value?.version === next.version) return;
        game.value = next;
        onUpdate(next, Date.now());
    };

    const watch = async (id: string) => {
        const current = ++run;
        let longPolling = true;
        const isActive = () => current === run;
        game.value = null;
        notFound.value = false;
        while (isActive()) {
            const known = game.value as LiveGame | null;
            // Eingetragen oder abgebrochen: es kommt nichts mehr
            if (known?.status === 'done' || known?.status === 'aborted') return;
            if (known && longPolling) {
                const result = await waitForLiveGame(id, known.version, WAIT_MS);
                if (!isActive()) return;
                if (result === 'unsupported') longPolling = false;
                else if (!result) { offline.value = true; await sleep(POLL_MS); }
                else if ('game' in result) accept(result.game);
                else offline.value = false;
                continue;
            }
            const loaded = await getLiveGame(id);
            if (!isActive()) return;
            if (loaded) accept(loaded);
            else if (game.value) offline.value = true;
            notFound.value = !game.value;
            if (!loaded || !longPolling) await sleep(POLL_MS);
        }
    };

    const stop = () => {
        run++;
        game.value = null;
        notFound.value = false;
        offline.value = false;
    };
    onBeforeUnmount(stop);

    return { game, notFound, offline, watch, stop };
};
