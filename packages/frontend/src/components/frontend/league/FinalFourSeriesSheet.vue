<template>
    <BottomSheet v-model:visible="visible" fit>
        <template #header>
            <div v-if="team1 && team2">
                <div class="ffs-round">{{ title }}</div>
                <div class="ffs-headline">{{ headline }}</div>
            </div>
        </template>

        <div v-if="team1 && team2">
            <div v-for="(match, index) in result.games" :key="match._id || index">
                <div class="ffs-game-title">Spiel {{ index + 1 }}</div>
                <MatchElement :match="match" gameType="league" timestamp="date"/>
            </div>
            <!-- Noch kein Spiel: die Paarung ohne Ergebnis -->
            <MatchElement v-if="!result.games.length" :match="openMatch" gameType="league"/>

            <div class="ffs-meta">Best of {{ BEST_OF }}</div>
        </div>
    </BottomSheet>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import BottomSheet from '@/components/shared/BottomSheet.vue';
import MatchElement from '@/components/shared/MatchElement/MatchElement.vue';
import { getSeriesTeamName, SeriesResult } from './LeagueUtilFunctions';

const BEST_OF = 3;

const visible = defineModel<boolean>('visible', { default: false });

const props = defineProps({
    title: { type: String, required: true },
    team1: { type: Object as () => Team | undefined, default: undefined },
    team2: { type: Object as () => Team | undefined, default: undefined },
    result: { type: Object as () => SeriesResult, required: true },
});

const headline = computed(() => {
    const { winner, team1Wins, team2Wins, games } = props.result;
    if (winner)
        return `${getSeriesTeamName(winner, '')} gewinnt ${Math.max(team1Wins, team2Wins)} : ${Math.min(team1Wins, team2Wins)}`;
    if (!games.length)
        return 'Noch nicht gespielt';
    return `Stand ${team1Wins} : ${team2Wins}`;
});

// Die Setzliste traegt 0 Treffer, ohne Treffer zeigt MatchElement "–" statt 0 : 0
const withoutScores = (team: Team) => ({ ...team, players: team.players.map(({ score: _score, ...player }) => player) });
const openMatch = computed(() => ({ _id: '', team1: withoutScores(props.team1!), team2: withoutScores(props.team2!) }) as Match);
</script>

<style scoped>
.ffs-round {
    font-size: 12px;
    font-weight: 700;
    color: var(--main-color);
}
.ffs-headline {
    font-size: 18px;
    font-weight: 800;
    color: var(--bp-text-strong);
    line-height: 1.25;
}

.ffs-game-title {
    margin-bottom: 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--bp-text-muted);
}

.ffs-meta {
    margin-top: 2px;
    font-size: 12px;
    color: var(--bp-text-subtle);
}
</style>
