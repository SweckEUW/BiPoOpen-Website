import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildPlaces, findFixedPlace, getFocusPlaces, getMatchLocation } from './places';
import { FIXED_PLACES } from './fixedPlaces';
import { getMinGames, getPlaceStats, getPlayerPlaces } from './placeStats';
import { computePlaceRecord } from './placeRecord';
import { getTournamentEntries } from './tournamentPlaces';
import { getApproxLocation, getExactLocation } from './geocoding';
import type { ResultEntry } from '@/components/frontend/results/resultsUtil';
import type { LiveGame } from '@/components/frontend/biPoKnecht/knechtLive';

const STAMMHAUS = { lat: 51.83249, lng: 8.31731 };
const PUB: GameLocation = { name: 'Kneipe am Markt', lat: 51.85, lng: 8.3 };

const team = (names: string[], score: number): Team => ({ _id: 't', players: names.map((name, index) => ({ _id: 'p', name, score: index ? 0 : score })) });
let id = 0;
const game = (location: GameLocation | null | undefined, names1 = ['Anna Muster'], score1 = 10, names2 = ['Ben Beispiel'], score2 = 5, time = Date.UTC(2026, 10, 14, 20)): ResultEntry => {
    const match: Match = { _id: `g${id++}`, team1: team(names1, score1), team2: team(names2, score2), time, location };
    return { match, type: 'open', time };
};

describe('Feste Orte', () => {
    it('kuerzt genaue Standorte im Umkreis mit dem festen Namen ab, auch rueckwirkend', () => {
        const match = game({ name: 'Kaspar-von-Zumbusch-Straße 6', lat: STAMMHAUS.lat + 0.0002, lng: STAMMHAUS.lng }).match;
        expect(getMatchLocation(match)?.name).toBe('Stammhaus');
    });
    it('waehlt bei Nachbarn den naechsten und jeder feste Ort findet sich selbst', () => {
        FIXED_PLACES.forEach(place => expect(findFixedPlace(place, 100)?.name).toBe(place.name));
    });
    it('laesst andere und ungefaehre Orte in Ruhe', () => {
        expect(getMatchLocation(game(PUB).match)?.name).toBe('Kneipe am Markt');
        expect(getMatchLocation(game({ name: 'Wiedenbrück', ...STAMMHAUS, approx: true }).match)?.name).toBe('Wiedenbrück');
        expect(getMatchLocation(game(null).match)).toBeNull();
    });
    it('findet den Ort bei ungenauem GPS nur mit Toleranz', () => {
        const point = { lat: STAMMHAUS.lat + 0.001, lng: STAMMHAUS.lng };    // etwa 110 m
        expect(findFixedPlace(point)).toBeNull();
        expect(findFixedPlace(point, 100)?.name).toBe('Stammhaus');
    });
});

describe('Orte aus Spielen', () => {
    it('fasst nahe genaue Orte zusammen, zaehlt Spiele ohne Ort nicht und sortiert nach Spielen', () => {
        const places = buildPlaces([game(PUB), game({ ...PUB, lat: PUB.lat + 0.0002 }), game({ name: 'Stammhaus', ...STAMMHAUS }), game(undefined)]).filter(place => place.games.length);
        expect(places.map(place => [place.id, place.games.length])).toEqual([['Kneipe am Markt', 2], ['Stammhaus', 1]]);
    });
    it('fasst ungefaehre Orte nach Ortsteil zusammen und trennt gleiche Namen in anderen Staedten', () => {
        const place = (address: string, lat: number): GameLocation => ({ name: 'Innenstadt', address, lat, lng: 8, approx: true });
        const places = buildPlaces([game(place('A', 51.8)), game(place('A', 51.81)), game(place('B', 52))]).filter(entry => entry.games.length);
        expect(places.map(entry => [entry.id, entry.games.length])).toEqual([['Innenstadt', 2], ['Innenstadt 2', 1]]);
    });
    it('zeigt ein Live-Spiel auch an einem neuen Ort', () => {
        const live = { id: 'l', match: game(PUB).match } as LiveGame;
        const place = buildPlaces([], [live]).find(entry => entry.live.length);
        expect(place).toMatchObject({ id: 'Kneipe am Markt', games: [] });
    });
    it('richtet den Ausschnitt nicht nach weit entfernten Orten aus', () => {
        const places = buildPlaces([game(PUB), game(PUB), game({ name: 'Mallorca', lat: 39.5, lng: 2.7 })]);
        expect(getFocusPlaces(places).map(place => place.id)).toEqual(['Kneipe am Markt']);
    });
    it('laesst wenige Spiele am Rand aus dem Ausschnitt', () => {
        const edge = { name: 'Rand', lat: 51.8, lng: 8.3 };
        const near = { name: 'Nebenan', lat: 51.848, lng: 8.3 };
        const places = buildPlaces([...Array.from({ length: 8 }, () => game(PUB)), ...Array.from({ length: 6 }, () => game(near)), game(edge)]);
        expect(getFocusPlaces(places).map(place => place.id)).toEqual(['Kneipe am Markt', 'Nebenan']);
    });
});

describe('Auswertung je Ort', () => {
    const entries = [
        game(PUB, ['Anna Muster', 'Cleo Test'], 10, ['Ben Beispiel'], 7),
        game(PUB, ['Anna Muster'], 10, ['Ben Beispiel'], 3),
        game(PUB, ['Anna Muster'], 5, ['Ben Beispiel'], 10),
        game(PUB, ['Anna Muster'], 8, ['Ben Beispiel'], 8),
    ];
    it('kuert die beste Siegquote ab der Mindestzahl an Spielen, Unentschieden ist kein Sieg', () => {
        const { best, playerCount, hits } = getPlaceStats(buildPlaces(entries)[0]);
        expect(best.map(player => player.name)).toEqual(['Anna Muster', 'Ben Beispiel']);     // Cleo: 100 %, aber nur 1 Spiel
        expect(best[0]).toEqual({ name: 'Anna Muster', games: 4, wins: 2, winrate: 0.5 });
        expect(playerCount).toBe(3);
        expect(hits).toBe(61);
    });
    it('waechst mit den Spielen am Ort, mit Unter- und Obergrenze', () => {
        expect([1, 40, 500].map(getMinGames)).toEqual([3, 4, 20]);
    });
    it('liefert die Tische eines Spielers', () => {
        const places = getPlayerPlaces(buildPlaces([...entries, game({ name: 'Stammhaus', ...STAMMHAUS })]), 'anna muster');
        expect(places.map(entry => [entry.place.id, entry.games, entry.isBest])).toEqual([['Kneipe am Markt', 4, true], ['Stammhaus', 1, false]]);
    });
});

describe('Rekord: bester Spieler an den meisten Orten', () => {
    const HOUR = 3600 * 1000;
    // Drei Spiele hintereinander, damit der Sieger ueber der Mindestzahl liegt
    const wins = (location: GameLocation, winner: string, loser: string, from: number) =>
        [0, 1, 2].map(i => game(location, [winner], 10, [loser], 5, (from + i) * HOUR));
    const other: GameLocation = { name: 'Garage', lat: 51.9, lng: 8.3 };
    const record = (entries: ResultEntry[]) => computePlaceRecord(buildPlaces(entries));

    it('zaehlt die Orte und behaelt den Halter bei Gleichstand', () => {
        const { history, counts, placeCount } = record([...wins(PUB, 'Anna', 'Cleo', 1), ...wins(other, 'Ben', 'Cleo', 10)]);
        expect(placeCount).toBe(2);
        expect([...counts]).toEqual([['Anna', 1], ['Ben', 1]]);
        expect(history).toEqual({ value: 1, reigns: [{ holders: ['Anna'], from: 3 * HOUR }], values: [1, 1] });
    });
    it('gibt den Rekord weiter, wenn der Halter einen Ort verliert', () => {
        const { history, counts } = record([...wins(PUB, 'Anna', 'Cleo', 1), ...wins(PUB, 'Ben', 'Anna', 10)]);
        expect([...counts]).toEqual([['Ben', 1]]);
        expect(history.reigns.map(reign => reign.holders)).toEqual([['Anna'], ['Ben']]);
    });
    it('zaehlt den Ort bei genau gleicher Bilanz fuer beide', () => {
        const team = [0, 1, 2].map(i => game(PUB, ['Anna', 'Ben'], 10, ['Cleo'], 5, i * HOUR));
        expect([...record(team).counts]).toEqual([['Anna', 1], ['Ben', 1]]);
    });
});

describe('BiPo Open', () => {
    it('zaehlt gespielte Turnierspiele beim Stammhaus', () => {
        const played = { ...game(undefined).match, time: undefined };
        const open = { _id: 'offen', team1: { _id: 'a', players: [{ _id: 'p', name: 'Anna Muster' }] }, team2: undefined } as unknown as Match;
        const tournament = { groupPhase: { matches: [[played, open]] }, koPhase: { matches: [] } } as unknown as Tournament;
        const [place] = buildPlaces(getTournamentEntries([{ year: '2025', tournament, time: Date.UTC(2025, 6, 1, 14) }]));
        expect([place.id, place.games.length, place.games[0].type]).toEqual(['Stammhaus', 1, 'tournament']);
        expect(getPlaceStats(place)).toMatchObject({ hits: 15, playerCount: 2, best: [] });
    });
});

describe('Adresse zum Standort', () => {
    afterEach(() => vi.unstubAllGlobals());
    const house = { properties: { housenumber: '5', street: 'Musterweg', district: 'Batenhorst', city: 'Rheda-Wiedenbrück', postcode: '33378' }, geometry: { coordinates: [8.31, 51.8] } };
    const stub = () => {
        const fetchMock = vi.fn(async (_url: string) => new Response(JSON.stringify({ features: [house] })));
        vi.stubGlobal('fetch', fetchMock);
        return fetchMock;
    };
    it('ungefaehr: nur Ortsteil und gerundete Koordinaten, die genaue Stelle verlaesst das Handy nicht', async () => {
        const fetchMock = stub();
        expect(await getApproxLocation(51.812345, 8.312345)).toEqual({ name: 'Batenhorst', address: 'Rheda-Wiedenbrück', lat: 51.81, lng: 8.31, approx: true });
        expect(fetchMock.mock.calls[0][0]).not.toContain('51.8123');
    });
    it('genau: Strasse mit Hausnummer', async () => {
        stub();
        expect(await getExactLocation(51.812345, 8.312345)).toMatchObject({ name: 'Musterweg 5', address: '33378 Rheda-Wiedenbrück', lat: 51.81235 });
    });
});
