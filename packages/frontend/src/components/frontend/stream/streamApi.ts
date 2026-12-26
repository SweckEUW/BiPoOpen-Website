import axios from 'axios';
import { liveUrl } from '../biPoKnecht/knechtLive';

// Verbindungsaufbau fuer den Livestream (WebRTC). Ueber den Server laufen nur Angebot und Antwort, Bild und Ton gehen
// direkt vom Kamera-Handy zu den Zuschauern.

// STUN: sagt einem Handy nur seine oeffentliche Adresse. In manchen (Mobilfunk-)Netzen reicht das nicht, dann braeuchte
// es zusaetzlich einen Vermittlungsserver (TURN), der hier eingetragen wird.
export const RTC_CONFIG: RTCConfiguration = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }] };

const WAIT_MS = 7000;
const TIMEOUT = { timeout: WAIT_MS + 10000 };

export type StreamKey = { gameId: string; token: string };
// ended: kein Stream oder laufendes Spiel (mehr), full: zu viele Zuschauer
export class StreamError extends Error {
    constructor(public reason: 'ended' | 'full' | 'network') { super(reason); }
}

const post = async (path: string, body: unknown, config?: { timeout: number }) => {
    try {
        return (await axios.post(liveUrl(path), body, config)).data;
    } catch (error: any) {
        const status = error?.response?.status;
        throw new StreamError(status === 404 ? 'ended' : status === 409 ? 'full' : 'network');
    }
};

// ─── Kamera-Handy ───
export const startStream = async (gameId: string, audio: boolean): Promise<StreamKey> =>
    ({ gameId, token: (await post(`${gameId}/stream/start`, { audio })).token });
export const stopStream = (key: StreamKey) => post(`${key.gameId}/stream/stop`, { token: key.token }).catch(() => {});
export const pollViewers = async (key: StreamKey): Promise<{ id: string; offer: string }[]> =>
    (await post(`${key.gameId}/stream/poll`, { token: key.token, wait: WAIT_MS }, TIMEOUT)).viewers;
export const answerViewer = (key: StreamKey, viewerId: string, answer: string | null) =>
    post(`${key.gameId}/stream/answer`, { token: key.token, viewerId, answer });

// ─── Zuschauer ───
export const joinStream = async (gameId: string, offer: string): Promise<string> =>
    (await post(`${gameId}/stream/join`, { offer })).viewerId;
export const waitForAnswer = async (gameId: string, viewerId: string): Promise<string | null> =>
    (await post(`${gameId}/stream/answered`, { viewerId, wait: WAIT_MS }, TIMEOUT)).answer;

// Alle Verbindungswege sammeln und dann in einem Stueck verschicken (statt einzeln nachzureichen)
const GATHER_MS = 2500;
export const getCompleteDescription = async (connection: RTCPeerConnection) => {
    if (connection.iceGatheringState !== 'complete') await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, GATHER_MS);
        connection.addEventListener('icegatheringstatechange', () => {
            if (connection.iceGatheringState !== 'complete') return;
            clearTimeout(timer);
            resolve();
        });
    });
    return connection.localDescription!.sdp;
};
