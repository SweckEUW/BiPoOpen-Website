import { getEveningDate } from '@/components/shared/GameTimeline/gameTimeline';
import { toProfilePlayerName } from '@/components/frontend/playerProfile/PlayerProfileUtilFunctions';
import { getMatchScore } from '@/util/tournamentMatchFunctions';
import type { Place } from './places';

// Auswertung je Ort: wer gewinnt hier am meisten, wann wird gespielt

export type PlacePlayer = { name: string; games: number; wins: number; winrate: number };

export type PlaceStats = {
    ranking: PlacePlayer[];         // meiste Siege zuerst, der Erste ist der Koenig dieses Tisches
    weekday: string | null;         // haeufigster Wochentag, z.B. "Sa"
    firstTime: number | null;
};

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export const getPlaceRanking = (matches: Match[]): PlacePlayer[] => {
    const players = new Map<string, { games: number; wins: number }>();
    matches.forEach((match) => {
        const scores = [getMatchScore(match, true), getMatchScore(match, false)];
        [match.team1, match.team2].forEach((team, index) => team.players.forEach((player) => {
            // Liga-Teams zaehlen fuer die Person dahinter
            const name = toProfilePlayerName(player.name.trim());
            const record = players.get(name) ?? { games: 0, wins: 0 };
            record.games++;
            if (scores[index] > scores[1 - index]) record.wins++;
            players.set(name, record);
        }));
    });
    return [...players]
        .map(([name, { games, wins }]) => ({ name, games, wins, winrate: wins / games }))
        .sort((a, b) => b.wins - a.wins || b.winrate - a.winrate || a.name.localeCompare(b.name));
};

export const getPlaceStats = (place: Place): PlaceStats => {
    const times = place.games.map(entry => entry.time).filter(time => time > 0);
    const days = new Array(7).fill(0);
    times.forEach(time => days[getEveningDate(time).getDay()]++);
    return {
        ranking: getPlaceRanking(place.games.map(entry => entry.match)),
        weekday: times.length ? WEEKDAYS[days.indexOf(Math.max(...days))] : null,
        firstTime: times.length ? Math.min(...times) : null,
    };
};

export type PlayerPlace = PlacePlayer & { place: Place; isKing: boolean };

// Tische eines Spielers, die mit den meisten eigenen Spielen zuerst
export const getPlayerPlaces = (places: Place[], playerName: string): PlayerPlace[] => {
    const key = playerName.trim().toLowerCase();
    return places.flatMap((place) => {
        const ranking = getPlaceRanking(place.games.map(entry => entry.match));
        const own = ranking.find(player => player.name.toLowerCase() === key);
        return own ? [{ ...own, place, isKing: ranking[0] === own && own.wins > 0 }] : [];
    }).sort((a, b) => b.games - a.games);
};
