import type { RecordHistory } from '@/components/frontend/playerProfile/playerRecords';
import type { Place } from './places';
import { addToTally, getLeaders, rankPlayers, type PlaceTally } from './placeStats';

// Rekord "an den meisten Orten bester Spieler". Alle Spiele mit Ort der Reihe nach, denn eine Siegquote kann auch wieder
// sinken: dann verliert jemand einen Ort und vielleicht den Rekord.

// placeCount: alle Orte, an denen schon gespielt wurde
export type PlaceRecord = { history: RecordHistory; counts: Map<string, number>; placeCount: number };

export const computePlaceRecord = (places: Place[]): PlaceRecord => {
    const events = places
        .flatMap(place => place.games.map(entry => ({ place, entry })))
        .sort((a, b) => a.entry.time - b.entry.time);
    const tallies = new Map<Place, PlaceTally>(places.map(place => [place, new Map()]));
    const leaders = new Map<Place, string[]>();
    const gameCounts = new Map<Place, number>();
    let counts = new Map<string, number>();
    const reachedAt = new Map<string, number>();        // seit wann jemand seine jetzige Anzahl hat
    const history: RecordHistory = { value: 0, reigns: [], values: [] };

    events.forEach(({ place, entry }, index) => {
        const tally = tallies.get(place)!;
        addToTally(tally, entry.match);
        gameCounts.set(place, (gameCounts.get(place) ?? 0) + 1);
        // Gleichzeitige Spiele (Turniere ohne Uhrzeit) erst zusammen werten
        const next = events[index + 1];
        if (next?.place !== place || next.entry.time !== entry.time)
            leaders.set(place, getLeaders(rankPlayers(tally), gameCounts.get(place)!).map(player => player.name));
        if (next?.entry.time === entry.time) return;

        const previous = counts;
        counts = new Map();
        [...leaders.values()].flat().forEach(name => counts.set(name, (counts.get(name) ?? 0) + 1));
        counts.forEach((count, name) => { if (count !== previous.get(name)) reachedAt.set(name, entry.time); });

        // Bei Gleichstand bleibt der Rekord beim Halter, sonst bekommt ihn, wer die Anzahl zuerst hatte
        history.value = Math.max(0, ...counts.values());
        const holder = history.reigns.at(-1)?.holders[0];
        if (!history.value || (holder && counts.get(holder) === history.value)) return;
        const [name] = [...counts].filter(([, count]) => count === history.value)
            .map(([player]) => player)
            .sort((a, b) => reachedAt.get(a)! - reachedAt.get(b)!);
        history.reigns.push({ holders: [name], from: entry.time });
    });

    history.values = [...counts.values()];
    return { history, counts, placeCount: gameCounts.size };
};
