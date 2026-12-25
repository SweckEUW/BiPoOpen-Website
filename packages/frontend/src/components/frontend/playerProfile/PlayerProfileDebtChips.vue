<template>
    <!-- Offene Nackte Meilen und Shots als kleine Chips unter dem Namen, nur wenn etwas offen ist.
         Bei beiden nur Symbol und Zahl, sonst passen sie auf dem Handy nicht nebeneinander -->
    <div v-if="chips.length" class="pp-debt">
        <router-link v-for="chip in chips" :key="chip.path" :to="chip.path" class="pp-debt-chip" :aria-label="chip.label">
            <span aria-hidden="true">{{ chip.icon }}</span> {{ chip.open }}<template v-if="chips.length === 1"> offen</template>
        </router-link>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { getGameData, getCachedGameData, type GameData } from '@/util/gameDataCache';
import { getNackteMeilen } from '@/components/frontend/nackteMeilen/nackteMeilen';
import { getLeagueTeamsForPlayer } from '@/components/frontend/league/LeaguePlayersData';
import { getShots, type Shot } from '@/components/frontend/shots/shots';

const props = defineProps<{ playerName: string }>();

const gameData = shallowRef<GameData | null>(getCachedGameData());
const allShots = ref<Shot[]>([]);

watch(() => props.playerName, () => {
    getGameData().then(data => { gameData.value = data; }).catch(() => {});
    getShots().then(list => { allShots.value = list; }).catch(() => { allShots.value = []; });
}, { immediate: true });

// Liga-Spiele laufen unter dem Teamnamen
const ownNames = computed(() => [props.playerName, ...getLeagueTeamsForPlayer(props.playerName)].map(name => name.trim().toLowerCase()));
const isMe = (name: string) => ownNames.value.includes(name.trim().toLowerCase());

const openMiles = computed(() => {
    const data = gameData.value;
    return data ? getNackteMeilen([...data.openGames, ...data.leagueGames]).offen.filter(mile => isMe(mile.name)).length : 0;
});
const openShots = computed(() => allShots.value.filter(shot => isMe(shot.name) && !shot.drunkAt).length);

const chips = computed(() => [
    { icon: '🍑', open: openMiles.value, path: '/Nackte-Meilen', label: `${openMiles.value} ${openMiles.value === 1 ? 'nackte Meile' : 'nackte Meilen'} offen` },
    { icon: '🥃', open: openShots.value, path: '/Offene-Shots', label: `${openShots.value} ${openShots.value === 1 ? 'Shot' : 'Shots'} offen` },
].filter(chip => chip.open > 0));
</script>

<style scoped>
.pp-debt {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
}
.pp-debt-chip {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--bp-fill);
    color: var(--bp-text-secondary);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
}
</style>
