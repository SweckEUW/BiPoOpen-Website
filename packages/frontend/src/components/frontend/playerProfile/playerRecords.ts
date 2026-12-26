import { getKnechtCareerStats } from '@/components/frontend/biPoKnecht/knechtStats';
import { getLeagueTeamsForPlayer } from '@/components/frontend/league/LeaguePlayersData';
import { getEveningDate } from '@/components/shared/GameTimeline/gameTimeline';
import { getPlayerFormations } from './playerFormations';

// Rekorde ueber alle Spieler: Werte eines Spielers nach jedem Spiel und die Rekordhalter im Zeitverlauf.
// Rein, ohne Vue und ohne Netzwerk.

// 'most-hits' und 'most-wins' stehen nicht mehr im Profil, BiPo Wrapped zeigt sie weiter
export const RECORD_KEYS = [
    'most-games', 'most-wins', 'most-hits', 'best-winrate', 'most-hits-1v1', 'most-hits-2v2', 'most-games-evening',
    'streak-record', 'loss-streak-record', 'knecht-accuracy', 'knecht-hit-streak', 'airball-rate', 'miles-caused', 'different-formations',
    'fastest-win',
    'best-places',      // haengt von allen Spielen am Ort ab, kommt deshalb aus places/placeRecord.ts
] as const;

// Einen Rekord haelt, wer den Wert zuerst erreicht hat, bis ihn jemand uebertrifft: immer genau ein Spieler,
// nur beim schnellsten Sieg alle Sieger des Spiels.
export type RecordKey = typeof RECORD_KEYS[number];

// Quoten zaehlen erst ab einer Mindestmenge und koennen auch wieder sinken
export const RECORD_MINIMUMS: Partial<Record<RecordKey, number>> = {
    'best-winrate': 50,      // Spiele
    'knecht-accuracy': 100,  // Wuerfe
    'airball-rate': 100,     // Wuerfe
};

// Hier gewinnt der kleinere Wert, 0 = noch kein Wert
const isBetter = (key: RecordKey, value: number, other: number) =>
    key === 'fastest-win' ? value > 0 && (other <= 0 || value < other) : value > other;

// count: Spiele bzw. Wuerfe hinter dem Wert, nur bei Rekorden mit Mindestmenge von Bedeutung
export type RecordValue = { value: number; count: number };
export type RecordValues = Record<RecordKey, RecordValue>;

export type RecordReign = { holders: string[]; from: number };
// values: aktuelle Werte aller Spieler, die gewertet werden (fuer die Platzierung)
export type RecordHistory = { value: number; reigns: RecordReign[]; values: number[] };

export const isRecordQualified = (key: RecordKey, { count }: RecordValue) => count >= (RECORD_MINIMUMS[key] ?? 0);

const getPercent = (part: number, total: number) => total ? part / total * 100 : 0;

// Werte eines Spielers, Spiele der Reihe nach (aeltestes zuerst) mit add() dazugeben
export const createRecordTracker = (playerName: string) => {
    let games = 0, wins = 0, throws = 0, throwHits = 0, airballs = 0, streak = 0, losing = 0;
    // Liga-Spiele laufen unter dem Teamnamen
    const namesInMatch = [playerName, ...getLeagueTeamsForPlayer(playerName)];
    const getKnechtStats = (match: Match) => {
        if (!match.turns?.length) return null;
        for (const name of namesInMatch) {
            const stats = getKnechtCareerStats([match], name);
            if (stats) return stats;
        }
        return null;
    };
    const lowerNames = namesInMatch.map(name => name.toLowerCase());
    // Gegner mit 0 Treffern schulden eine nackte Meile (gleiche Regel wie nackteMeilen.ts, Turnierspiele zaehlen nicht).
    // Im Doppel bekommen beide Sieger die Meile gutgeschrieben
    const getMilesCaused = ({ team1, team2 }: Match) => {
        const opponents = team1.players.some(player => lowerNames.includes(player.name.toLowerCase())) ? team2 : team1;
        return opponents.players.filter(player => player.score === 0).length;
    };
    const formations = new Set<string>();
    const gamesByEvening = new Map<number, number>();
    const values = Object.fromEntries(RECORD_KEYS.map(key => [key, { value: 0, count: 0 }])) as RecordValues;
    const raise = (key: RecordKey, value: number) => { if (isBetter(key, value, values[key].value)) values[key].value = value; };

    const add = ({ match, source, time, won, hits, hitsTracked }: MatchHistoryEntry) => {
        games++;
        if (won) wins++;
        values['most-games'].value = games;
        values['most-wins'].value = wins;
        values['most-hits'].value += hits;
        values['best-winrate'] = { value: getPercent(wins, games), count: games };

        const isSize = (size: number) => match.team1.players.length === size && match.team2.players.length === size;
        if (hitsTracked && isSize(1)) raise('most-hits-1v1', hits);
        if (hitsTracked && isSize(2)) raise('most-hits-2v2', hits);

        if (source !== 'BiPo Open Turniere') values['miles-caused'].value += getMilesCaused(match);

        // Nur Spiele, die mit dem BiPo Knecht gezaehlt wurden
        const knecht = getKnechtStats(match);
        if (knecht) {
            throws += knecht.throws;
            throwHits += knecht.hits;
            airballs += knecht.airballs;
            values['knecht-accuracy'] = { value: getPercent(throwHits, throws), count: throws };
            values['airball-rate'] = { value: getPercent(airballs, throws), count: throws };
            raise('knecht-hit-streak', knecht.bestStreak);
            // Wie der Zaehler der Stellungen im Profil: jede zaehlt einmal
            getPlayerFormations([match], playerName).forEach(({ formation, count }) => { if (count) formations.add(formation.name); });
            values['different-formations'].value = formations.size;
        }

        // Spieldauer in Sekunden: Anfang und Ende kennt nur der BiPo Knecht
        if (won && match.turns?.length && match.time && match.endTime) raise('fastest-win', Math.floor((match.endTime - match.time) / 1000));

        // Serien und Abende nur ueber Spiele mit Zeitstempel
        if (time <= 0) return;
        streak = won ? streak + 1 : 0;
        losing = won ? 0 : losing + 1;
        raise('streak-record', streak);
        raise('loss-streak-record', losing);

        const evening = getEveningDate(time).getTime();
        gamesByEvening.set(evening, (gamesByEvening.get(evening) ?? 0) + 1);
        raise('most-games-evening', gamesByEvening.get(evening)!);
    };

    return { add, values };
};

export const getRecordValues = (playerName: string, matchHistory: MatchHistoryEntry[]): RecordValues => {
    const tracker = createRecordTracker(playerName);
    [...matchHistory].sort((a, b) => a.time - b.time).forEach(tracker.add);
    return tracker.values;
};

// Alle Spiele aller Spieler chronologisch durchgehen. Der Rekord wechselt nur, wenn jemand den Wert uebertrifft,
// bei Gleichstand bleibt er beim bisherigen Halter.
export const computeRecordHistory = (histories: { name: string; matchHistory: MatchHistoryEntry[] }[]): Record<RecordKey, RecordHistory> => {
    const events = histories
        .flatMap(({ name, matchHistory }) => matchHistory.map(entry => ({ name, entry })))
        .sort((a, b) => a.entry.time - b.entry.time);
    const trackers = new Map(histories.map(({ name }) => [name, createRecordTracker(name)]));
    const records = Object.fromEntries(RECORD_KEYS.map(key => [key, { value: 0, reigns: [], values: [] }])) as unknown as Record<RecordKey, RecordHistory>;

    const setHolder = (key: RecordKey, name: string, value: number, time: number) => {
        const record = records[key];
        record.value = value;
        if (record.reigns.at(-1)?.holders[0] !== name) record.reigns.push({ holders: [name], from: time });
    };

    // Schnellster Sieg: im Doppel halten ihn beide Partner, deshalb beginnt mit jedem neuen Bestwert ein neuer Abschnitt
    let fastestMatch: Match | null = null;
    const updateFastestWin = (name: string, value: number, { match, time }: MatchHistoryEntry) => {
        const record = records['fastest-win'];
        if (isBetter('fastest-win', value, record.value)) {
            record.value = value;
            record.reigns.push({ holders: [name], from: time });
            fastestMatch = match;
        } else if (match === fastestMatch && value === record.value) record.reigns.at(-1)!.holders.push(name);
    };

    const rateKeys = RECORD_KEYS.filter(key => RECORD_MINIMUMS[key]);
    const countKeys = RECORD_KEYS.filter(key => !RECORD_MINIMUMS[key] && key !== 'fastest-win');
    const updateRates = (time: number) => rateKeys.forEach(key => {
        // Der Halter zuerst, damit er bei Gleichstand bleibt
        const holder = records[key].reigns.at(-1)?.holders[0];
        let best: { name: string; value: number } | null = holder ? { name: holder, value: trackers.get(holder)!.values[key].value } : null;
        trackers.forEach(({ values }, name) => {
            if (isRecordQualified(key, values[key]) && values[key].value > (best?.value ?? 0)) best = { name, value: values[key].value };
        });
        if (best) setHolder(key, best.name, best.value, time);
    });

    events.forEach(({ name, entry }, index) => {
        const { add, values } = trackers.get(name)!;
        add(entry);
        countKeys.forEach(key => {
            if (values[key].value > records[key].value) setHolder(key, name, values[key].value, entry.time);
        });
        updateFastestWin(name, values['fastest-win'].value, entry);
        // Quoten erst, wenn alle Spieler eines Spiels verrechnet sind, sonst wechselt der Rekord kurz hin und her
        if (events[index + 1]?.entry.time !== entry.time) updateRates(entry.time);
    });

    RECORD_KEYS.forEach(key => {
        records[key].values = [...trackers.values()].map(({ values }) => values[key])
            .filter(entry => entry.value > 0 && isRecordQualified(key, entry))
            .map(entry => entry.value);
    });

    return records;
};

// Platz unter allen Spielern. Bei Gleichstand mit dem Rekordhalter Platz 2: der Rekord gehoert dem, der zuerst da war
export const getRecordRank = (key: RecordKey, own: RecordValue, { values }: RecordHistory, isHolder: boolean): number | null => {
    if (isHolder) return 1;
    if (own.value <= 0 || !isRecordQualified(key, own)) return null;
    return Math.max(2, values.filter(value => isBetter(key, value, own.value)).length + 1);
};
