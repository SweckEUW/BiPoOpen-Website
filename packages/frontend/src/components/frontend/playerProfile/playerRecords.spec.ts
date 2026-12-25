import { describe, expect, it } from 'vitest';
import { LEAGUE_PLAYER_DATA } from '@/components/frontend/league/LeaguePlayersData';
import { computeRecordHistory, getRecordRank, getRecordValues, isRecordQualified } from './playerRecords';

const HOUR = 3600 * 1000;
const START = new Date('2026-05-01T20:00:00').getTime();

const players = (names: string[]) => ({ players: names.map(name => ({ name, score: 0 })) });
const entry = (time: number, won: boolean, extra: Partial<MatchHistoryEntry> = {}, size = 1, turns?: Turn[]) => ({
    match: { team1: players(['Anna', 'Cleo'].slice(0, size)), team2: players(['Ben', 'Dora'].slice(0, size)), turns },
    time, won, hits: 0, hitsTracked: true, ownScore: 0, opponentScore: 0, source: '', ...extra,
} as unknown as MatchHistoryEntry);
const results = (count: number, wins: number, from = START) =>
    Array.from({ length: count }, (_, i) => entry(from + i * 48 * HOUR, i < wins));

describe('getRecordValues', () => {
    it('trennt Treffer in einem Spiel nach 1v1 und 2v2 und laesst nicht erfasste Treffer weg', () => {
        const values = getRecordValues('Anna', [
            entry(START, true, { hits: 10 }), entry(START + HOUR, true, { hits: 12 }), entry(START + 2 * HOUR, true, { hits: 7 }, 2),
            entry(START + 3 * HOUR, true, { hits: 20, hitsTracked: false }, 2),
        ]);
        expect(values['most-hits-1v1'].value).toBe(12);
        expect(values['most-hits-2v2'].value).toBe(7);
    });

    it('zaehlt Spiele nach Mitternacht zum selben Abend', () => {
        const values = getRecordValues('Anna', [START, START + 5 * HOUR, START + 24 * HOUR].map(time => entry(time, true)));
        expect(values['most-games-evening'].value).toBe(2);
    });

    it('nimmt Wurfquote und Trefferserie aus dem Knecht', () => {
        const turn = (type: Turn['type'], data = {}) => ({ teamIndex: 0, playerIndex: 0, type, data, time: 0 } as unknown as Turn);
        const values = getRecordValues('Anna', [entry(START, true, {}, 1, [
            turn('hit', { cupIndex: 0 }), turn('bomb', { cupIndex1: 0, cupIndex2: 1, cupIndex3: 2 }), turn('miss'), turn('miss'),
        ])]);
        expect(values['knecht-accuracy']).toEqual({ value: 50, count: 4 });
        expect(values['knecht-hit-streak'].value).toBe(2);
        expect(isRecordQualified('knecht-accuracy', values['knecht-accuracy'])).toBe(false);
    });
});

describe('Rekorde zum Batteln', () => {
    it('schreibt nackte Meilen den Gegnern gut, ausser bei Turnieren', () => {
        const mile = (source: string) => {
            const game = entry(START, true, { source }, 2);
            [game.match.team1.players[0].score, game.match.team1.players[1].score, game.match.team2.players[0].score] = [0, 10, 5];
            return game;
        };
        const history = [mile('Offene Spiele 2v2'), mile('BiPo Open Turniere')];
        expect(getRecordValues('Anna', history)['miles-caused'].value).toBe(1);   // Dora hat 0
        expect(getRecordValues('Cleo', history)['miles-caused'].value).toBe(1);
        expect(getRecordValues('ben', history)['miles-caused'].value).toBe(1);    // Anna hat 0
    });

    it('berechnet die Airballquote ueber alle Wuerfe', () => {
        const turn = (type: Turn['type']) => ({ teamIndex: 0, playerIndex: 0, type, data: {}, time: 0 }) as unknown as Turn;
        const values = getRecordValues('Anna', [entry(START, true, {}, 1, [turn('airball'), turn('miss')]), entry(START + HOUR, true, {}, 1, [turn('miss'), turn('miss')])]);
        expect(values['airball-rate']).toEqual({ value: 25, count: 4 });
        expect(isRecordQualified('airball-rate', values['airball-rate'])).toBe(false);
    });

    it('zaehlt jede Stellung nur einmal', () => {
        const hit = (cupIndex: number) => ({ teamIndex: 0, playerIndex: 0, type: 'hit', data: { cupIndex }, time: 0 }) as unknown as Turn;
        const history = [
            entry(START, true, {}, 1, [hit(4)]),                            // Arschlochbecher
            entry(START + HOUR, true, {}, 1, [hit(4), hit(1), hit(2)]),     // nochmal, dazu Friedrich März
        ];
        expect(getRecordValues('Anna', history)['different-formations'].value).toBe(2);
        expect(getRecordValues('Ben', history)['different-formations'].value).toBe(0);
    });
});

describe('Knecht-Rekorde in der Liga', () => {
    it('zaehlt Wuerfe, die unter dem Teamnamen eingetragen sind', () => {
        const { playerName, teamName } = LEAGUE_PLAYER_DATA[0];
        const turns = [{ teamIndex: 0, playerIndex: 0, type: 'hit', data: { cupIndex: 0 }, time: 0 }] as unknown as Turn[];
        const game = entry(START, true, {}, 1, turns);
        game.match.team1.players[0].name = teamName;
        expect(getRecordValues(playerName, [game])['knecht-accuracy']).toEqual({ value: 100, count: 1 });
    });
});

describe('computeRecordHistory', () => {
    it('wertet die Siegquote erst ab der Mindestmenge', () => {
        const history = computeRecordHistory([
            { name: 'Anna', matchHistory: results(49, 49) },
            { name: 'Ben', matchHistory: results(50, 25) },
        ]);
        expect(history['best-winrate'].value).toBe(50);
        expect(history['best-winrate'].reigns.map(reign => reign.holders)).toEqual([['Ben']]);
    });

    it('gibt die Siegquote weiter, wenn der Halter abrutscht', () => {
        const history = computeRecordHistory([
            { name: 'Anna', matchHistory: results(100, 50) },
            { name: 'Ben', matchHistory: results(50, 30) },
        ]);
        expect(history['best-winrate'].reigns.map(reign => reign.holders)).toEqual([['Anna'], ['Ben']]);
        expect(history['best-winrate'].value).toBe(60);
    });

    it('laesst den Rekord bei Gleichstand beim bisherigen Halter', () => {
        const history = computeRecordHistory([
            { name: 'Anna', matchHistory: [entry(START, true, { hits: 12 })] },
            { name: 'Ben', matchHistory: [entry(START + HOUR, true, { hits: 12 })] },
        ]);
        expect(history['most-hits-1v1'].reigns).toEqual([{ holders: ['Anna'], from: START }]);
    });
});

describe('Schnellster Sieg', () => {
    // Doppel Anna & Cleo gegen Ben & Dora, eine Entry je Spieler auf dasselbe Spiel
    const game = (time: number, seconds: number, turns = [{}] as unknown as Turn[]) => {
        const { match } = entry(time, true, {}, 2, turns);
        Object.assign(match, { time, endTime: time + seconds * 1000 });
        return (won: boolean) => entry(time, won, { match }, 2);
    };

    it('zaehlt nur Siege, die mit dem Knecht gezaehlt wurden', () => {
        const fast = game(START, 300), slow = game(START + HOUR, 600), untracked = game(START + 2 * HOUR, 60, []);
        expect(getRecordValues('Anna', [fast(true), slow(true), untracked(true)])['fastest-win'].value).toBe(300);
        expect(getRecordValues('Ben', [fast(false), slow(true)])['fastest-win'].value).toBe(600);
        expect(getRecordValues('Ben', [fast(false)])['fastest-win'].value).toBe(0);
    });

    it('gehoert beiden Siegern, bis jemand schneller gewinnt', () => {
        const first = game(START, 600), slower = game(START + HOUR, 700), faster = game(START + 2 * HOUR, 300);
        const record = computeRecordHistory([
            { name: 'Anna', matchHistory: [first(true), slower(false), faster(true)] },
            { name: 'Ben', matchHistory: [first(false), slower(true), faster(true)] },
            { name: 'Cleo', matchHistory: [first(true), slower(false), faster(false)] },
        ])['fastest-win'];
        expect(record.value).toBe(300);
        expect(record.reigns).toEqual([{ holders: ['Anna', 'Cleo'], from: START }, { holders: ['Anna', 'Ben'], from: START + 2 * HOUR }]);
        expect(getRecordRank('fastest-win', { value: 600, count: 0 }, record, false)).toBe(3);
        expect(getRecordRank('fastest-win', { value: 0, count: 0 }, record, false)).toBeNull();
    });
});
