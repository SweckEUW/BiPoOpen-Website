<template>
    <!-- Erfolge kurz zusammengefasst, alles Weitere im Drawer -->
    <section class="pp-section">
        <div class="pp-section-head">
            <h2 class="pp-section-title">Erfolge</h2>
            <span class="pp-section-aside">{{ unlockedCount }} freigeschaltet</span>
        </div>

        <div class="pp-card pp-sum">
            <div v-if="titles.length" class="pp-sum-titles">
                <button v-for="badge in titles" :key="badge.id" type="button" class="pp-sum-title" @click="open('badges')">
                    <span class="material-icons pp-sum-title-mark" aria-hidden="true">{{ badge.icon }}</span>
                    <span class="pp-sum-title-icon"><span class="material-icons">{{ badge.icon }}</span></span>
                    <b>{{ badge.label }}</b>
                    <span>{{ badge.caption }}</span>
                </button>
            </div>

            <div class="pp-sum-tiles">
                <button v-for="tile in TILES" :key="tile.tab" type="button" class="pp-sum-tile" :style="{ '--tile': tile.color }" @click="open(tile.tab)">
                    <span><b>{{ counts[tile.tab].unlocked }}</b> / {{ counts[tile.tab].total }}</span>
                    <small>{{ tile.label }}</small>
                    <span class="pp-sum-bar"><span :style="{ width: `${getPercent(counts[tile.tab])}%` }"></span></span>
                </button>
            </div>

            <!-- Gehaltene Rekorde: die hat immer nur einer, den schnellsten Sieg im Doppel beide Partner. Stellungen und Abzeichen stehen im Drawer -->
            <template v-if="heldRecords.length">
                <div class="pp-sum-label">Deine Rekorde</div>
                <div class="pp-sum-chips">
                    <button v-for="badge in heldRecords" :key="badge.id" type="button" class="pp-sum-chip" :class="{ 'is-negative': badge.record!.negative }" @click="open('records')">
                        <span aria-hidden="true">{{ badge.emoji }}</span>
                        <span>{{ badge.label }} <small v-if="badge.record!.note">{{ badge.record!.note }}</small></span>
                        <b>{{ formatRecordValue(badge.record!.own, badge.record!.unit, badge.record!.total) }}</b>
                    </button>
                </div>
            </template>

            <button type="button" class="pp-sum-all" @click="open('records')">
                Alle Erfolge <i class="pi pi-angle-right" aria-hidden="true"></i>
            </button>
        </div>

        <PlayerProfileAchievementsSheet v-model:visible="sheetVisible" v-model:tab="sheetTab" :badges="badges" :formations="formations" :playerName="playerName"/>
    </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import PlayerProfileAchievementsSheet from './PlayerProfileAchievementsSheet.vue';
import { getAchievementCounts, getNegativeRecordBadges, getRecordBadges, type AchievementCount, type AchievementTab } from './achievements';
import { formatRecordValue } from './BadgeRegistry';
import type { PlayerFormation } from './playerFormations';

const props = defineProps<{
    badges: PlayerBadge[];
    formations: PlayerFormation[];
    playerName: string;
}>();

const TILES: { tab: AchievementTab; label: string; color: string }[] = [
    { tab: 'records', label: 'Rekorde', color: 'var(--bp-gold-icon)' },
    { tab: 'badges', label: 'Abzeichen', color: 'var(--bp-secondary-text)' },
    { tab: 'formations', label: 'Stellungen', color: 'var(--main-color)' },
];

const counts = computed(() => getAchievementCounts(props.badges, props.formations));
const unlockedCount = computed(() => Object.values(counts.value).reduce((sum, count) => sum + count.unlocked, 0));
const getPercent = ({ unlocked, total }: AchievementCount) => total ? Math.round(unlocked / total * 100) : 0;

const titles = computed(() => props.badges.filter(badge => badge.group === 'title' && !badge.locked).sort((a, b) => b.time - a.time));
const heldRecords = computed(() => [...getRecordBadges(props.badges), ...getNegativeRecordBadges(props.badges)].filter(badge => !badge.locked));

// ─── Drawer ───
const sheetVisible = ref(false);
const sheetTab = ref<AchievementTab>('records');
const open = (tab: AchievementTab) => {
    sheetTab.value = tab;
    sheetVisible.value = true;
};
</script>

<style scoped>
button {
    font: inherit;
    color: inherit;
    text-align: left;
    border: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}

.pp-sum {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 12px;
}

/* ── Titel ── */
.pp-sum-titles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
    gap: 8px;
}
.pp-sum-title {
    position: relative;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    padding: 10px 12px;
    border-radius: 14px;
    background: linear-gradient(120deg, #F6C95A 0%, #CB8F22 100%);
    color: #3A2905;
    font-size: 12px;

    b {
        margin-top: 8px;
        font-size: 15px;
        font-weight: 800;
        line-height: 1.2;
    }
}
.pp-sum-title-icon {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: rgba(255, 255, 255, .35);

    .material-icons {
        font-size: 17px;
    }
}
.pp-sum-title-mark {
    position: absolute;
    right: -10px;
    bottom: -12px;
    font-size: 72px;
    opacity: .16;
}

/* ── Zaehler ── */
.pp-sum-tiles {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
}
.pp-sum-tile {
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 9px 11px 11px;
    border-radius: 12px;
    background: var(--bp-fill-soft);
    font-size: 12px;
    color: var(--bp-text-muted);

    b {
        font-size: 18px;
        font-weight: 800;
        color: var(--bp-text-strong);
    }
    small {
        margin-bottom: 7px;
        font-size: 12px;
    }
}
.pp-sum-bar {
    display: block;
    height: 4px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--bp-fill-strong);

    span {
        display: block;
        height: 100%;
        border-radius: 2px;
        background: var(--tile, var(--main-color));
    }
}

/* ── Rekorde ── */
.pp-sum-label {
    margin: 4px 0 -4px;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--bp-gold);
}
.pp-sum-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}
.pp-sum-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 5px 12px;
    border-radius: 17px;
    background: var(--bp-gold-weak);
    color: var(--bp-text-strong);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.2;

    b {
        flex-shrink: 0;
        font-weight: 800;
    }
    small {
        font-size: 11px;
        font-weight: 500;
        color: var(--bp-text-muted);
    }
}
.pp-sum-chip.is-negative {
    background: var(--bp-primary-weak);
}

/* ── Drawer oeffnen ── */
.pp-sum-all {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 2px;
    width: 100%;
    min-height: 48px;
    border-radius: 14px;
    background: var(--bp-text-strong);
    color: var(--bp-surface);
    font-size: 15px;
    font-weight: 800;
}
</style>
