<template>
    <!-- Laufendes Spiel als Karte, antippen oeffnet den Live-Ticker. Fuer Startseite und Karte -->
    <router-link :to="`/Live/${game.id}`" class="hl-card" :class="{ 'hl-card--paused': view.paused }">
        <!-- Pausiert: Pause-Symbol mittig ueber der Kachel -->
        <span v-if="view.paused" class="hl-pause" role="img" aria-label="Pausiert"><span></span><span></span></span>
        <div class="hl-teams">
            <div v-for="teamIndex in [0, 1]" :key="teamIndex" class="hl-team">
                <span class="hl-color" :style="{ background: getTeamColor(view.match, teamIndex) }"></span>
                <span class="hl-name" v-fit-text>{{ view.teamNames[teamIndex] }}</span>
                <span class="hl-score">{{ view.score[teamIndex] }}</span>
            </div>
        </div>
        <div class="hl-meta">
            <span>{{ view.paused ? 'Pausiert' : view.phase }}<template v-if="view.minute !== null"> · {{ view.minute }}'</template></span>
            <span v-if="view.lastAction" class="hl-last">{{ view.lastAction }}</span>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getTeamColor } from '@/components/frontend/biPoKnecht/KnechtUtilFunctions';
import { getLiveView } from './liveView';

const props = defineProps<{ game: Parameters<typeof getLiveView>[0] }>();
const view = computed(() => getLiveView(props.game));
</script>

<style scoped>
.hl-card{
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border-radius: 16px;
    background: var(--bp-surface);
    box-shadow: 0 1px 3px rgba(0, 0, 0, .06);
    color: inherit;
    text-decoration: none;
}
/* Pausiert: Inhalt gedaempft, rundes Pause-Symbol in der Mitte (Farben der Seite) */
.hl-card--paused > :not(.hl-pause){ opacity: .45; }
.hl-pause{
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: var(--main-color);
    box-shadow: 0 4px 14px rgba(0, 0, 0, .18);
    transform: translate(-50%, -50%);
}
.hl-pause span{
    width: 5px;
    height: 18px;
    border-radius: 2px;
    background: white;
}
.hl-teams{
    display: flex;
    flex-direction: column;
    gap: 4px;
}
.hl-team{
    display: flex;
    align-items: center;
    gap: 8px;
}
.hl-color{
    flex-shrink: 0;
    width: 4px;
    height: 20px;
    border-radius: 2px;
}
.hl-name{
    flex: 1;
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    font-size: 15px;
    font-weight: 700;
    color: var(--bp-text-strong);
}
.hl-score{
    font-size: 20px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: var(--bp-text-strong);
}
.hl-meta{
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;
    color: var(--bp-text-muted);
}
.hl-last{
    color: var(--bp-text);
}
</style>
