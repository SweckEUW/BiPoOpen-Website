<template>
    <!-- WP-05 · Weltrangliste: Top 5 mit Platz-Verlauf seit Januar -->
    <span class="wr-kick wr-a1 sr-kick">WELTRANGLISTE {{ year }}</span>
    <h2 class="wr-big wr-a1 sr-title">{{ ranking.headline[0] }}<br>{{ ranking.headline[1] }}</h2>

    <div class="sr-box wr-a2">
        <span class="sr-box-head"><span class="wr-label">TOP 5 IM {{ monthLabel }}</span><span class="wr-label">VERLAUF JAN BIS {{ monthShort }}</span></span>
        <div v-for="row in ranking.top" :key="row.key" class="sr-row">
            <b class="wr-big sr-rank" :style="{ color: row.rank === 1 ? '#F3CF6B' : '#FFFFFF' }">{{ row.rank }}</b>
            <WrappedAvatar :name="row.name" :size="34" :ring="row.rank === 1 ? '#F3CF6B' : 'rgba(255,255,255,0.6)'" />
            <span class="sr-name">
                <b v-fit-text>{{ row.name }}</b>
                <span>{{ formatNumber(row.rating) }} Elo<br>Januar: {{ row.janRank ? `Platz ${row.janRank}` : '–' }}</span>
            </span>
            <svg width="80" height="34" viewBox="0 0 80 34" class="sr-spark" aria-hidden="true">
                <path d="M3 4 H77" stroke="rgba(255,255,255,0.15)" stroke-dasharray="2 3" />
                <path :d="sparkPath(row.ranks)" fill="none" :stroke="colorOf(row)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" />
                <circle v-if="sparkEnds(row.ranks)" :cx="sparkEnds(row.ranks)!.first.x" :cy="sparkEnds(row.ranks)!.first.y" r="3" fill="rgba(255,255,255,0.5)" />
                <circle v-if="sparkEnds(row.ranks)" :cx="sparkEnds(row.ranks)!.last.x" :cy="sparkEnds(row.ranks)!.last.y" r="3.5" :fill="colorOf(row)" />
            </svg>
            <span class="sr-move" :class="moveClass(row.move)">{{ moveLabel(row.move) }}</span>
        </div>
    </div>

    <div v-if="ranking.riser || ranking.jump" class="sr-tiles wr-a3">
        <div v-if="ranking.riser" class="wr-tile sr-tile">
            <span aria-hidden="true" style="font-size: 16px">🚀</span>
            <b v-fit-text>{{ ranking.riser.name }}</b>
            <span>Aufstieg des Jahres · +{{ ranking.riser.gain }} {{ ranking.riser.gain === 1 ? 'Platz' : 'Plätze' }}</span>
        </div>
        <div v-if="ranking.jump" class="wr-tile sr-tile">
            <span aria-hidden="true" style="font-size: 16px">📈</span>
            <b>+{{ formatNumber(ranking.jump.gain) }} Elo</b>
            <span>größter Sprung · {{ ranking.jump.name }}</span>
        </div>
    </div>
    <div v-if="ranking.longestLeader" class="wr-tile wr-a4 sr-leader">
        <span aria-hidden="true" style="font-size: 20px">👑</span>
        <span><b>{{ ranking.longestLeader.name }}: {{ ranking.longestLeader.weeks }} {{ ranking.longestLeader.weeks === 1 ? 'Woche' : 'Wochen' }}</b> auf Platz 1, so lange wie niemand sonst {{ year }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWrapped } from '../wrappedContext';
import { MONTHS_SHORT, formatNumber, getYearRanking, type RankingRow } from '../wrappedStats';
import WrappedAvatar from '../WrappedAvatar.vue';

const { year, data } = useWrapped();
const ranking = computed(() => getYearRanking(data.value!, year)!);

// Letzter Monat mit Daten (im Dezember "DEZEMBER")
const MONTHS_LONG_UPPER = ['JANUAR', 'FEBRUAR', 'MÄRZ', 'APRIL', 'MAI', 'JUNI', 'JULI', 'AUGUST', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DEZEMBER'];
const lastMonth = computed(() => {
    const now = new Date();
    return now.getFullYear() > year ? 11 : now.getMonth();
});
const monthLabel = computed(() => MONTHS_LONG_UPPER[lastMonth.value]);
const monthShort = computed(() => MONTHS_SHORT[lastMonth.value].toUpperCase());

// Platz je Monat als Linie: Platz 1 oben, ab Platz 14 unten
const point = (rank: number, month: number) => ({ x: 3 + month * 74 / 11, y: 4 + (Math.min(rank, 14) - 1) * 2 });
const sparkPoints = (ranks: (number | null)[]) => ranks
    .map((rank, month) => rank === null ? null : point(rank, month))
    .filter((entry): entry is { x: number; y: number } => !!entry);
const sparkPath = (ranks: (number | null)[]) => sparkPoints(ranks)
    .map((entry, pointIndex) => `${pointIndex ? 'L' : 'M'}${entry.x.toFixed(1)} ${entry.y.toFixed(1)}`).join(' ');
const sparkEnds = (ranks: (number | null)[]) => {
    const points = sparkPoints(ranks);
    return points.length ? { first: points[0], last: points[points.length - 1] } : null;
};

const colorOf = (row: RankingRow) => row.rank === 1 ? '#F3CF6B' : (row.move ?? 0) < 0 ? '#FF8A96' : '#6EE7A0';
const moveClass = (move: number | null) => move === null ? 'sr-move--new' : move > 0 ? 'sr-move--up' : move < 0 ? 'sr-move--down' : 'sr-move--same';
const moveLabel = (move: number | null) => move === null ? 'neu' : move > 0 ? `▲ ${move}` : move < 0 ? `▼ ${-move}` : '=';
</script>

<style scoped>
.sr-kick{
    margin-top: 18px;
    color: #FF8A96;
}
.sr-title{
    margin: 10px 0 14px;
    font-size: 38px;
}
.sr-box{
    display: flex;
    flex-direction: column;
    padding: 10px 10px 6px;
    border-radius: 18px;
    background: rgba(255, 255, 255, .06);
}
.sr-box-head{
    display: flex;
    justify-content: space-between;
    padding: 0 4px 6px;
}
.sr-row{
    display: flex;
    align-items: center;
    gap: 9px;
    height: 60px;
    padding: 0 4px;

    & + &{ border-top: 1px solid rgba(255, 255, 255, .08); }
}
.sr-rank{
    width: 18px;
    font-size: 22px;
    text-align: center;
}
.sr-name{
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;

    b{ font-size: 14px; white-space: nowrap; }
    span{ font-size: 11.5px; line-height: 1.3; opacity: .7; }
}
.sr-spark{
    flex-shrink: 0;
}
.sr-move{
    width: 40px;
    padding: 3px 0;
    border-radius: 8px;
    font-size: 11.5px;
    font-weight: 800;
    text-align: center;
}
.sr-move--up{ background: rgba(110, 231, 160, .18); color: #6EE7A0; }
.sr-move--down{ background: rgba(242, 92, 107, .18); color: #FF8A96; }
.sr-move--same, .sr-move--new{ background: rgba(255, 255, 255, .1); color: rgba(255, 255, 255, .8); }
.sr-tiles{
    display: flex;
    gap: 8px;
    margin-top: 10px;
}
.sr-tile{
    flex: 1;
    gap: 1px;
    min-width: 0;
    padding: 11px 12px;
    background: rgba(255, 255, 255, .08);

    b{ font-size: 17px; white-space: nowrap; }
    span:last-child{ font-size: 11.5px; line-height: 1.25; opacity: .8; }
}
.sr-leader{
    flex-direction: row;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
    padding: 11px 14px;
    background: rgba(255, 255, 255, .08);
    font-size: 13px;
    line-height: 1.3;
}
</style>
