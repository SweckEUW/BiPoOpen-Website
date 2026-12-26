import { toProfilePlayerName } from '@/components/frontend/playerProfile/PlayerProfileUtilFunctions';
import { getMatchScore } from '@/util/tournamentMatchFunctions';
import type { Place } from './places';

// Auswertung je Ort: wer gewinnt hier am meisten, wie viel wurde getroffen

export type PlacePlayer = { name: string; games: number; wins: number; winrate: number };

export type PlaceStats = {
    playerCount: number;
    best: PlacePlayer[];            // beste Siegquote zuerst, nur mit genug Spielen (minGames) und mindestens einem Sieg
    minGames: number;
    hits: number;                   // Treffer beider Teams in allen Spielen, gerundet (Altdaten haben halbe)
};

// Mindestspiele fuer die Bestenliste: ein Zehntel der Spiele am Ort. Mindestens 3, damit ein einzelner Sieg nicht reicht,
// hoechstens 20, sonst kaemen im Stammhaus nur noch die Stammspieler in die Liste.
export const getMinGames = (gameCount: number) => Math.min(20, Math.max(3, Math.ceil(gameCount / 10)));

// Spiele und Siege je Spieler
export type PlaceTally = Map<string, { games: number; wins: number }>;

export const addToTally = (tally: PlaceTally, match: Match) => {
    const scores = [getMatchScore(match, true), getMatchScore(match, false)];
    [match.team1, match.team2].forEach((team, index) => team.players.forEach((player) => {
        // Liga-Teams zaehlen fuer die Person dahinter
        const name = toProfilePlayerName(player.name.trim());
        const record = tally.get(name) ?? { games: 0, wins: 0 };
        record.games++;
        if (scores[index] > scores[1 - index]) record.wins++;
        tally.set(name, record);
    }));
};

// Beste Siegquote zuerst, bei Gleichstand mehr Siege
export const rankPlayers = (tally: PlaceTally): PlacePlayer[] => [...tally]
    .map(([name, { games, wins }]) => ({ name, games, wins, winrate: wins / games }))
    .sort((a, b) => b.winrate - a.winrate || b.wins - a.wins || a.name.localeCompare(b.name));

// Alle Spieler am Ort
export const getPlaceRanking = (matches: Match[]): PlacePlayer[] => {
    const tally: PlaceTally = new Map();
    matches.forEach(match => addToTally(tally, match));
    return rankPlayers(tally);
};

const getBestPlayers = (ranking: PlacePlayer[], gameCount: number) =>
    ranking.filter(player => player.wins && player.games >= getMinGames(gameCount));

export const isLevel = (a: PlacePlayer, b: PlacePlayer) => a.wins === b.wins && a.games === b.games;

// Beste Spieler des Ortes: mehrere nur bei genau gleicher Bilanz
export const getLeaders = (ranking: PlacePlayer[], gameCount: number) => {
    const best = getBestPlayers(ranking, gameCount);
    return best.filter(player => isLevel(player, best[0]));
};

export const getPlaceStats = (place: Place): PlaceStats => {
    const matches = place.games.map(entry => entry.match);
    const hits = matches.reduce((sum, match) => sum + (getMatchScore(match, true) ?? 0) + (getMatchScore(match, false) ?? 0), 0);
    const ranking = getPlaceRanking(matches);
    return {
        playerCount: ranking.length,
        best: getBestPlayers(ranking, matches.length),
        minGames: getMinGames(matches.length),
        hits: Math.round(hits),
    };
};

export type PlayerPlace = PlacePlayer & { place: Place; isBest: boolean };

// Tische eines Spielers, die mit den meisten eigenen Spielen zuerst
export const getPlayerPlaces = (places: Place[], playerName: string): PlayerPlace[] => {
    const key = playerName.trim().toLowerCase();
    return places.flatMap((place) => {
        const ranking = getPlaceRanking(place.games.map(entry => entry.match));
        const own = ranking.find(player => player.name.toLowerCase() === key);
        return own ? [{ ...own, place, isBest: getLeaders(ranking, place.games.length).includes(own) }] : [];
    }).sort((a, b) => b.games - a.games);
};
