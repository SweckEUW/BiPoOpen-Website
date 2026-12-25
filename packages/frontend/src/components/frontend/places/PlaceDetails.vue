<template>
    <!-- Infos zu einem Ort: Zahlen, laufende Spiele, bester Spieler, letzte Spiele -->
    <div class="PlaceDetails">
        <template v-if="place.live.length">
            <h3 class="pd-label pd-label--first">Gerade live</h3>
            <LiveGameCard v-for="game in place.live" :key="game.id" :game="game" class="pd-live"/>
        </template>

        <div v-if="!place.games.length" class="pd-empty">Hier wurde noch kein Spiel mit Standort eingetragen.</div>
        <template v-else>
            <div class="pd-stats">
                <div><b>{{ place.games.length.toLocaleString('de-DE') }}</b><span>{{ place.games.length === 1 ? 'Spiel hier' : 'Spiele hier' }}</span></div>
                <div><b>{{ stats.ranking.length }}</b><span>Spieler</span></div>
                <div><b>{{ stats.weekday ?? '–' }}</b><span>meist gespielt</span></div>
            </div>

            <router-link v-if="king" :to="getPlayerProfilePath(king.name)" class="pd-king">
                <Avatar :name="king.name" class="pd-king-avatar"/>
                <span>
                    <span class="pd-king-label">👑 König dieses Tisches</span>
                    <b>{{ king.name }}</b>
                    <small>{{ formatRecord(king) }}</small>
                </span>
            </router-link>
            <router-link v-for="(player, index) in runnersUp" :key="player.name" :to="getPlayerProfilePath(player.name)" class="pd-player">
                <span class="pd-rank">{{ index + 2 }}</span>
                <span class="pd-player-name">{{ player.name }}</span>
                <span class="pd-muted">{{ formatRecord(player) }}</span>
            </router-link>

            <h3 class="pd-label">Letzte Spiele hier</h3>
            <MatchElement v-for="entry in place.games.slice(0, visibleCount)" :key="entry.match._id" :match="entry.match" :gameType="entry.type" showChip timestamp="date" showElo/>
            <button v-if="visibleCount < place.games.length" type="button" class="pd-all" @click="visibleCount += PAGE_SIZE">Ältere Spiele laden</button>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Avatar from '@/components/shared/Avatar.vue';
import MatchElement from '@/components/shared/MatchElement/MatchElement.vue';
import LiveGameCard from '@/components/frontend/live/LiveGameCard.vue';
import { getPlayerProfilePath } from '@/util/util';
import type { Place } from './places';
import { getPlaceStats, type PlacePlayer } from './placeStats';

const props = defineProps<{ place: Place }>();

const PAGE_SIZE = 20;
const visibleCount = ref(3);

const stats = computed(() => getPlaceStats(props.place));
const winners = computed(() => stats.value.ranking.filter(player => player.wins));
const king = computed<PlacePlayer | undefined>(() => winners.value[0]);
const runnersUp = computed(() => winners.value.slice(1, 3));

const formatRecord = ({ wins, winrate }: PlacePlayer) => `${wins} ${wins === 1 ? 'Sieg' : 'Siege'} hier · ${Math.round(winrate * 100)} %`;
</script>

<style scoped>
.PlaceDetails{
    display: flex;
    flex-direction: column;
}
.pd-muted{
    font-size: 12px;
    color: var(--bp-text-muted);
}
.pd-empty{
    padding: 18px 0;
    text-align: center;
    font-size: 14px;
    color: var(--bp-text-muted);
}
.pd-live{
    margin-bottom: 10px;
}
.pd-live :deep(.Match){ border-color: #E5484D; }
.pd-stats{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin-bottom: 10px;
}
.pd-stats div{
    display: flex;
    flex-direction: column;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--bp-fill-soft);
}
.pd-stats b{
    font-size: 19px;
    font-weight: 800;
}
.pd-stats span{
    font-size: 12px;
    color: var(--bp-text-muted);
}
.pd-king{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border-radius: 14px;
    background: var(--bp-gold-card);
    color: var(--bp-text-strong);
    text-decoration: none;
}
.pd-king > span{
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
}
.pd-king-avatar{
    flex-shrink: 0;
    width: 44px !important;
    height: 44px !important;
}
.pd-king-label{
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--bp-gold);
}
.pd-king b{
    font-size: 16px;
    overflow-wrap: anywhere;
}
.pd-king small{
    font-size: 12px;
    color: var(--bp-text-secondary);
}
.pd-player{
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
    padding: 0 4px;
    border-bottom: 1px solid var(--bp-border);
    color: var(--bp-text-strong);
    font-size: 14px;
    text-decoration: none;
}
.pd-rank{
    width: 14px;
    color: var(--bp-text-muted);
}
.pd-player-name{
    flex: 1;
    min-width: 0;
    font-weight: 700;
    overflow-wrap: anywhere;
}
.pd-label{
    margin: 16px 0 8px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .06em;
    text-transform: uppercase;
    color: var(--bp-text-muted);
}
.pd-label--first{
    margin-top: 0;
}
.pd-all{
    min-height: 44px;
    margin-top: 8px;
    border: none;
    border-radius: 12px;
    background: var(--bp-fill);
    color: var(--bp-text-strong);
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
}
</style>
