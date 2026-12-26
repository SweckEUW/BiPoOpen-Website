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
                <div><b>{{ stats.playerCount }}</b><span>Spieler</span></div>
                <div><b>{{ stats.hits.toLocaleString('de-DE') }}</b><span>Treffer hier</span></div>
            </div>

            <router-link v-if="best" :to="getPlayerProfilePath(best.name)" class="pd-best">
                <Avatar :name="best.name" class="pd-best-avatar"/>
                <span>
                    <span class="pd-best-label">👑 Bester Spieler hier</span>
                    <b>{{ best.name }}</b>
                    <small>{{ formatRecord(best) }}</small>
                </span>
            </router-link>
            <router-link v-for="(player, index) in runnersUp" :key="player.name" :to="getPlayerProfilePath(player.name)" class="pd-player">
                <!-- Genau gleiche Bilanz wie der Erste: auch Platz 1 -->
                <span class="pd-rank">{{ isLevel(player, best!) ? 1 : index + 2 }}</span>
                <span class="pd-player-name">{{ player.name }}</span>
                <span class="pd-muted">{{ formatRecord(player) }}</span>
            </router-link>
            <div v-if="best" class="pd-muted pd-hint">Nach Siegquote, ab {{ stats.minGames }} Spielen hier</div>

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
import { getPlaceStats, isLevel, type PlacePlayer } from './placeStats';

const props = defineProps<{ place: Place }>();

const PAGE_SIZE = 20;
const visibleCount = ref(3);

const stats = computed(() => getPlaceStats(props.place));
const best = computed<PlacePlayer | undefined>(() => stats.value.best[0]);
const runnersUp = computed(() => stats.value.best.slice(1, 3));

const formatRecord = ({ games, wins, winrate }: PlacePlayer) => `${Math.round(winrate * 100)} % · ${wins} von ${games} gewonnen`;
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
.pd-hint{
    margin-top: 8px;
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
.pd-best{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border-radius: 14px;
    background: var(--bp-gold-card);
    color: var(--bp-text-strong);
    text-decoration: none;
}
.pd-best > span{
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.35;
}
.pd-best-avatar{
    flex-shrink: 0;
    width: 44px !important;
    height: 44px !important;
}
.pd-best-label{
    font-size: 11px;
    font-weight: 800;
    letter-spacing: .05em;
    text-transform: uppercase;
    color: var(--bp-gold);
}
.pd-best b{
    font-size: 16px;
    overflow-wrap: anywhere;
}
.pd-best small{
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
