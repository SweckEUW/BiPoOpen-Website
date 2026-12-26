import { onMounted, shallowRef } from 'vue';
import type { ResultEntry } from '@/components/frontend/results/resultsUtil';
import { onGameSaved } from '@/components/shared/GameEntry/useAddGame';
import { getCachedGameData, getGameData, type GameDataTournament } from '@/util/gameDataCache';
import { checkIfMatchFinished } from '@/util/tournamentMatchFunctions';
import { FIXED_PLACES } from './fixedPlaces';

// Spiele der BiPo-Open-Turniere fuer die Karte. Turnierspiele speichern keinen Ort: Das BiPo Open findet immer im Stammhaus statt.

// Spiel auf der Karte: offenes Spiel, Liga, Cup oder Turnier
export type PlaceEntry = Omit<ResultEntry, 'type'> & { type: ResultEntry['type'] | 'tournament' };

const { name, address, lat, lng } = FIXED_PLACES.find(place => place.name === 'Stammhaus')!;
const TOURNAMENT_LOCATION: GameLocation = { name, address, lat, lng };

// time: ohne Zeitstempel im Spiel das Turnierdatum, nur zum Sortieren. match.time bleibt dann leer
export const getTournamentEntries = (tournaments: GameDataTournament[]): PlaceEntry[] =>
    tournaments.flatMap(({ tournament, time }) =>
        [...tournament.groupPhase.matches, ...tournament.koPhase.matches].flat()
            .filter(checkIfMatchFinished)
            .map(match => ({ match: { ...match, location: TOURNAMENT_LOCATION }, type: 'tournament' as const, time: match.time || time })));

// Turnierspiele aus dem gemeinsamen Cache. Leer, bis sie geladen sind: die Karte wartet nicht darauf
export const useTournamentEntries = () => {
    const entries = shallowRef<PlaceEntry[]>(getTournamentEntries(getCachedGameData()?.tournaments ?? []));
    const load = () => getGameData()
        .then((data) => { entries.value = getTournamentEntries(data.tournaments); })
        .catch(() => { /* Karte zeigt dann nur die anderen Spiele */ });
    onMounted(load);
    onGameSaved(load);
    return entries;
};
