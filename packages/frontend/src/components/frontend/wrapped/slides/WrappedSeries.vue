<template>
    <!-- Eine Final-Four-Serie: Sieger oben, Siege in der Serie -->
    <div class="WrappedSeries" :class="{ 'WrappedSeries--final': final }">
        <span v-for="(team, teamIndex) in [series.winner, series.loser]" :key="teamIndex" class="ws-team" :class="{ 'ws-team--won': teamIndex === 0 }">
            <WrappedAvatar :name="team.name" :logo="team.logo" :size="18" />
            <span v-fit-text class="ws-name">{{ team.name }}</span>
            <b>{{ team.wins }}</b>
        </span>
    </div>
</template>

<script setup lang="ts">
import type { SeriesBox } from '../wrappedStats';
import WrappedAvatar from '../WrappedAvatar.vue';

defineProps<{ series: SeriesBox; final?: boolean }>();
</script>

<style scoped>
.WrappedSeries{
    box-sizing: border-box;
    width: 100%;
    padding: 3px 9px;
    border: 1px solid rgba(255, 255, 255, .12);
    border-radius: 10px;
    background: rgba(255, 255, 255, .08);
    font-size: 12px;
}
.WrappedSeries--final{
    border: 1.5px solid #7ED6EA;
    background: rgba(126, 214, 234, .16);
}
.ws-team{
    display: flex;
    align-items: center;
    gap: 6px;
    height: 24px;
    opacity: .55;
}
.ws-team--won{
    font-weight: 800;
    opacity: 1;
}
.ws-name{
    flex: 1;
    min-width: 0;
    white-space: nowrap;
}
</style>
