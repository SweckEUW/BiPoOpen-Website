import type { KnechtAction } from '../biPoKnecht/knechtEngine';
import type { LiveGame } from '../biPoKnecht/knechtLive';

// Beispiel zum Ansehen der Oberflaeche (/Entwickler): ein laufendes Spiel mit Platzhalter statt echtem Livestream.
// Nur auf diesem Geraet, es wird nichts gesendet oder gespeichert.
export const MOCK_GAME_ID = 'beispiel';
export const isMockGame = (id: string) => id === MOCK_GAME_ID;

const player = (name: string) => ({ _id: name, name, score: 0 });

export const createMockGame = (now = Date.now()): LiveGame => {
    const startedAt = now - 12 * 60000;
    const throws: Omit<Extract<KnechtAction, { type: 'throw' }>, 'type' | 'time'>[] = [
        { player: 0, outcome: 'hit', cup: 4 }, { player: 1, outcome: 'miss' },
        { player: 0, outcome: 'miss' }, { player: 1, outcome: 'hit', cup: 1 },
        { player: 0, outcome: 'miss' }, { player: 1, outcome: 'hit', cup: 7 },
        { player: 0, outcome: 'airball' }, { player: 1, outcome: 'miss' },
        { player: 0, outcome: 'hit', cup: 2 }, { player: 1, outcome: 'miss' },
        { player: 0, outcome: 'hit', cup: 5 }, { player: 1, outcome: 'miss' },
        { player: 0, outcome: 'miss' },
    ];
    return {
        id: MOCK_GAME_ID,
        match: {
            _id: MOCK_GAME_ID,
            team1: { _id: 'team1', players: [player('Simon Weck'), player('Matthias Weck')] },
            team2: { _id: 'team2', players: [player('Patrick Pohlmann'), player('Leo Straub')] },
            location: { name: 'Stammhaus', lat: 51.83249, lng: 8.31731 },
        } as Match,
        startTeamIndex: 0,
        startedAt,
        actions: throws.map((entry, index) => ({ type: 'throw', ...entry, time: startedAt + (index + 1) * 50000 })),
        version: 1,
        status: 'live',
        devices: [],
        savingBy: null,
        endedBy: null,
        updatedAt: now,
        stream: { id: MOCK_GAME_ID, audio: true, startedAt },
    };
};

const WIDTH = 1280;
const HEIGHT = 720;
const THROW_MS = 2200;

// Platzhalter-Bild: Tisch von der Seite mit fliegendem Ball
const draw = (context: CanvasRenderingContext2D, time: number) => {
    context.fillStyle = '#1B2438';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.fillStyle = '#2B3753';
    context.fillRect(140, 500, 1000, 26);
    context.fillRect(220, 526, 22, 194);
    context.fillRect(1038, 526, 22, 194);
    [{ x: 190, color: '#EA5160' }, { x: 910, color: '#61C3D9' }].forEach(({ x, color }) => {
        context.fillStyle = color;
        for (let cup = 0; cup < 4; cup++) {
            const left = x + cup * 46;
            context.beginPath();
            context.moveTo(left, 440);
            context.lineTo(left + 40, 440);
            context.lineTo(left + 33, 500);
            context.lineTo(left + 7, 500);
            context.fill();
        }
    });
    const progress = (time % THROW_MS) / THROW_MS;
    const direction = Math.floor(time / THROW_MS) % 2 ? 1 - progress : progress;
    context.fillStyle = 'white';
    context.beginPath();
    context.arc(210 + direction * 860, 430 - Math.sin(progress * Math.PI) * 220, 11, 0, Math.PI * 2);
    context.fill();
    context.font = '700 40px sans-serif';
    context.textAlign = 'center';
    context.fillStyle = 'rgba(255, 255, 255, .75)';
    context.fillText('Platzhalter für den Livestream', WIDTH / 2, 170);
};

export const createMockStream = () => {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const context = canvas.getContext('2d')!;
    const startedAt = Date.now();
    draw(context, 0);
    const timer = setInterval(() => draw(context, Date.now() - startedAt), 33);
    const stream = canvas.captureStream(30);
    return { stream, stop: () => { clearInterval(timer); stream.getTracks().forEach(track => track.stop()); } };
};
