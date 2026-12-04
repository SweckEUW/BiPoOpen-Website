<template>
    <!-- Spieltage im Jahr: 53 Wochen (Spalten) x 7 Tage (Mo-So), Farbe nach Spielen am Abend -->
    <div class="WrappedHeatmap">
        <div class="wh-months" :style="{ fontSize: `${monthSize}px` }"><span v-for="month in MONTHS_SHORT" :key="month">{{ month }}</span></div>
        <div class="wh-grid" :style="{ gridTemplateRows: `repeat(7, ${cellHeight}px)`, gap: `${gap}px` }" role="img" :aria-label="`Spieltage: ${playedDays} Tage mit Spielen`">
            <span v-for="(games, cellIndex) in cells" :key="cellIndex" :style="{ background: colorOf(games), borderRadius: `${radius}px` }"></span>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { MONTHS_SHORT } from './wrappedStats';

const props = withDefaults(defineProps<{
    cells: number[];
    // Farbe je Stufe, erste = kein Spiel. Stufen: 0, 1-2, 3-5, 6-9, ab 10 Spiele (bei weniger Farben zusammengefasst)
    palette: string[];
    cellHeight?: number;
    gap?: number;
    radius?: number;
    monthSize?: number;
}>(), { cellHeight: 4.6, gap: 1.2, radius: 1.5, monthSize: 9.5 });

const LEVELS = [1, 3, 6, 10];
const colorOf = (games: number) => {
    if (games < 0) return 'transparent';
    const level = LEVELS.filter(threshold => games >= threshold).length;
    return props.palette[Math.min(level, props.palette.length - 1)];
};
const playedDays = computed(() => props.cells.filter(games => games > 0).length);
</script>

<style scoped>
.WrappedHeatmap{
    display: flex;
    flex-direction: column;
    gap: 6px;
}
.wh-months{
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    padding-left: 2px;
    opacity: .6;
}
.wh-grid{
    display: grid;
    grid-auto-flow: column;
    grid-template-columns: repeat(53, 1fr);
}
</style>
