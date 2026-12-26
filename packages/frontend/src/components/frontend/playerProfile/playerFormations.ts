import { KNECHT_FORMATIONS, type KnechtFormation } from '@/components/frontend/biPoKnecht/knechtFormations';
import { getLeagueTeamsForPlayer } from '@/components/frontend/league/LeaguePlayersData';
import { getFormationMoments } from '@/components/shared/MatchElement/cupHistory';

// Stellungen im Spielerprofil: welche benannten Formationen des BiPo Knecht ein Spieler schon geschafft hat.
// Es zaehlt fuer das ganze Team, dessen Treffer die Becher so stehen laesst, im Doppel also auch fuer den Partner. Eigene Becher und Strafbecher sind keine Wuerfe.

export type PlayerFormation = { formation: KnechtFormation; count: number };

// Alle Formationen in der Reihenfolge des Knechts, noch nie geworfene mit count 0
export const getPlayerFormations = (matches: Match[], playerName: string): PlayerFormation[] => {
    // Liga-Spiele laufen unter dem Teamnamen
    const names = new Set([playerName, ...getLeagueTeamsForPlayer(playerName)].map(name => name.toLowerCase()));
    const counts = new Map<string, number>();

    matches.forEach(match => {
        if (!match.turns?.length) return;
        const teams = [match.team1, match.team2];
        if (!teams.some(team => team.players.some(player => names.has(player.name.toLowerCase())))) return;

        // Ein kaputter Spielverlauf darf nie das ganze Spielerprofil mitreissen: dieses Spiel dann auslassen
        try {
            getFormationMoments(match).forEach(({ turnIndex, formation }) => {
                const turn = match.turns![turnIndex];
                if (turn.type === 'owncup' || turn.type === 'penalty') return;
                const isOwnTeam = teams[turn.teamIndex]?.players.some(player => names.has(player.name.toLowerCase()));
                if (isOwnTeam) counts.set(formation.name, (counts.get(formation.name) ?? 0) + 1);
            });
        } catch { /* Spiel auslassen */ }
    });

    return KNECHT_FORMATIONS.map(formation => ({ formation, count: counts.get(formation.name) ?? 0 }));
};
