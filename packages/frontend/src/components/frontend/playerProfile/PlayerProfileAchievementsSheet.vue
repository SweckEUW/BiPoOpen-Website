<template>
    <!-- Alle Erfolge: Rekorde, Abzeichen und Stellungen zum Umschalten -->
    <BottomSheet v-model:visible="visible">
        <template #header>
            <div class="pp-ach-sheet-title">Erfolge</div>
        </template>

        <div class="pp-ach-tabs">
            <div class="pp-ach-switch" role="tablist">
                <button
                    v-for="option in TABS"
                    :key="option.value"
                    type="button"
                    role="tab"
                    :aria-selected="tab === option.value"
                    @click="selectTab(option.value, $event)"
                >{{ option.label }} <small>{{ counts[option.value].unlocked }}/{{ counts[option.value].total }}</small></button>
            </div>
        </div>

        <template v-if="tab === 'badges'">
            <template v-for="group in GROUPS" :key="group.key">
                <template v-if="groupedBadges[group.key].length">
                    <div class="pp-ach-group-label" :class="`pp-ach-group-label--${group.key}`">{{ group.label }}</div>

                    <div v-if="group.key === 'title'" class="pp-ach-titles">
                        <button v-for="badge in groupedBadges.title" :key="badge.id" type="button" class="pp-ach-title" :class="{ 'is-locked': badge.locked }" @click="openBadge(badge)">
                            <span class="pp-ach-title-icon"><span class="material-icons">{{ badge.locked ? 'lock' : badge.icon }}</span></span>
                            <span class="pp-ach-row-main">
                                <span class="pp-ach-label">{{ badge.label }}</span>
                                <span class="pp-ach-caption">{{ badge.caption }}</span>
                            </span>
                        </button>
                    </div>

                    <div v-else class="pp-ach-list">
                        <button v-for="badge in groupedBadges[group.key]" :key="badge.id" type="button" class="pp-ach-row" :class="{ 'is-locked': badge.locked }" @click="openBadge(badge)">
                            <span class="pp-ach-icon" :class="getIconClass(badge)">
                                <span v-if="badge.locked" class="material-icons">lock</span>
                                <template v-else>{{ badge.emoji }}</template>
                            </span>
                            <span class="pp-ach-row-main">
                                <span class="pp-ach-label">{{ getTitle(badge) }}</span>
                                <span class="pp-ach-caption">{{ getCaption(badge) }}</span>
                            </span>
                            <span v-if="badge.progress" class="pp-ach-progress"><span :style="{ width: `${getProgressPercent(badge)}%` }"></span></span>
                        </button>
                    </div>
                </template>
            </template>
        </template>

        <PlayerProfileFormations v-else-if="tab === 'formations'" :formations="formations"/>
        <PlayerProfileRecords v-else :badges="badges"/>
    </BottomSheet>

    <Dialog
        v-model:visible="dialogVisible"
        modal
        dismissableMask
        :style="{ width: '340px' }"
        :pt="{ header: { style: 'display:none' } }"
    >
        <div v-if="selectedBadge" class="pp-badge-detail">
            <span class="pp-ach-icon pp-ach-icon--large" :class="getIconClass(selectedBadge)">{{ selectedBadge.emoji }}</span>
            <div class="pp-badge-detail-label">{{ selectedBadge.label }}</div>
            <div class="pp-badge-detail-text">{{ selectedBadge.description }}</div>
            <div v-if="selectedBadge.locked" class="pp-badge-detail-meta">
                Noch nicht freigeschaltet<template v-if="selectedBadge.progress"> · {{ selectedBadge.caption }}</template>
            </div>
            <div v-else-if="selectedBadge.date" class="pp-badge-detail-meta">Erhalten am {{ selectedBadge.date }}</div>

            <!-- Gesperrte Titel stehen fuer alle Jahre, dafuer gibt es keine gemeinsame Besitzerliste -->
            <div v-if="hasHolders(selectedBadge)" class="pp-badge-detail-holders">
                <div v-if="holdersLoading" aria-busy="true">
                    <div class="bp-skeleton pp-badge-holders-skeleton" style="width: 70%"></div>
                    <div class="bp-skeleton pp-badge-holders-skeleton" style="width: 45%"></div>
                </div>
                <template v-else>
                    <div class="font-semibold">
                        {{ otherHolders.length }}
                        {{ otherHolders.length === 1 ? 'anderer Spieler hat' : 'andere Spieler haben' }}
                        dieses Abzeichen
                    </div>
                    <div v-if="otherHolders.length > 0 && otherHolders.length <= 5" class="pp-badge-detail-meta">
                        {{ otherHolders.join(', ') }}
                    </div>
                </template>
            </div>
        </div>
    </Dialog>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import Dialog from 'primevue/dialog';
import BottomSheet from '@/components/shared/BottomSheet.vue';
import PlayerProfileFormations from './PlayerProfileFormations.vue';
import PlayerProfileRecords from './PlayerProfileRecords.vue';
import { getAchievementCounts, getVisibleBadges, type AchievementTab } from './achievements';
import { getBadgeHolders } from './PlayerProfileUtilFunctions';
import type { PlayerFormation } from './playerFormations';

const props = defineProps<{
    badges: PlayerBadge[];
    formations: PlayerFormation[];
    playerName: string;
}>();

const visible = defineModel<boolean>('visible', { default: false });
const tab = defineModel<AchievementTab>('tab', { default: 'records' });

const TABS: { value: AchievementTab; label: string }[] = [
    { value: 'records', label: 'Rekorde' },
    { value: 'badges', label: 'Abzeichen' },
    { value: 'formations', label: 'Stellungen' },
];

type BadgeGroup = Exclude<PlayerBadgeGroup, 'record'>;
const GROUPS: { key: BadgeGroup; label: string }[] = [
    { key: 'title', label: 'Titel' },
    { key: 'milestone', label: 'Meilensteine' },
    { key: 'performance', label: 'Leistung' },
];

const counts = computed(() => getAchievementCounts(props.badges, props.formations));

// Jeder Tab beginnt oben
const selectTab = (value: AchievementTab, event: MouseEvent) => {
    tab.value = value;
    (event.currentTarget as HTMLElement).closest('.bs-content')?.scrollTo({ top: 0 });
};

// Freigeschaltet vor gesperrt, Titel neueste zuerst
const groupedBadges = computed(() => Object.fromEntries(GROUPS.map(({ key }) => [key, getVisibleBadges(props.badges)
    .filter(badge => badge.group === key)
    .sort((a, b) => Number(!!a.locked) - Number(!!b.locked) || (key === 'title' ? b.time - a.time : 0)),
])) as Record<BadgeGroup, PlayerBadge[]>);

// Erreichte Meilensteine mit Namen ("Legende", darunter "300 Spiele · 26.09.26"), offene mit dem Ziel
const getTitle = (badge: PlayerBadge) => badge.locked ? badge.label : badge.award?.title ?? badge.label;
const getCaption = (badge: PlayerBadge) => getTitle(badge) === badge.label
    ? badge.caption
    : [badge.label, badge.caption].filter(Boolean).join(' · ');

const getIconClass = (badge: PlayerBadge) => badge.locked ? 'is-locked' : `pp-ach-icon--${badge.group}`;

const getProgressPercent = ({ progress }: PlayerBadge) => progress ? Math.min(100, Math.round(progress.current / progress.target * 100)) : 0;

// ─── Detail-Dialog mit den anderen Besitzern ───
const dialogVisible = ref(false);
const selectedBadge = ref<PlayerBadge | null>(null);
const holderNames = ref<string[]>([]);
const holdersLoading = ref(false);

const otherHolders = computed(() => holderNames.value.filter(name => name !== props.playerName));
const hasHolders = (badge: PlayerBadge) => !(badge.group === 'title' && badge.locked);

const openBadge = async (badge: PlayerBadge) => {
    selectedBadge.value = badge;
    holderNames.value = [];
    dialogVisible.value = true;
    if (!hasHolders(badge)) return;

    holdersLoading.value = true;
    try {
        holderNames.value = await getBadgeHolders(badge.id);
    } finally {
        holdersLoading.value = false;
    }
};
</script>

<style scoped>
button {
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}

.pp-ach-sheet-title {
    font-size: 22px;
    font-weight: 800;
    color: var(--bp-text-strong);
}

/* ── Umschalter wie bei der Statistik im Profil, bleibt beim Scrollen oben ── */
.pp-ach-tabs {
    position: sticky;
    top: 0;
    z-index: 2;
    margin: 0 -1.25rem;
    padding: 0 1.25rem 12px;
    background: var(--p-drawer-background);
}
.pp-ach-switch {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    padding: 4px;
    border-radius: 12px;
    background: var(--bp-fill);

    button {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        justify-content: center;
        column-gap: 4px;
        padding: 8px 0;
        border: none;
        border-radius: 9px;
        background: transparent;
        color: var(--bp-text-muted);
        font-size: 13px;
        font-weight: 600;
    }
    button[aria-selected="true"] {
        background: var(--bp-surface);
        color: var(--bp-text-strong);
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    }
    small {
        font-size: 11px;
        color: var(--bp-text-muted);
    }
}

.pp-ach-group-label {
    margin: 18px 0 8px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}
.pp-ach-tabs + .pp-ach-group-label {
    margin-top: 0;
}
.pp-ach-group-label--title { color: var(--bp-gold); }
.pp-ach-group-label--performance { color: var(--bp-primary-text); }
.pp-ach-group-label--milestone { color: var(--bp-secondary-text); }

/* ── Titel ── */
.pp-ach-titles {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.pp-ach-title {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 12px 14px;
    border: none;
    border-radius: 14px;
    background: linear-gradient(110deg, #F6C95A 0%, #CB8F22 100%);
    color: #3A2905;

    .pp-ach-caption {
        color: inherit;
    }
}
.pp-ach-title-icon {
    display: grid;
    place-items: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: rgba(255, 255, 255, .35);

    .material-icons {
        font-size: 19px;
    }
}
.pp-ach-title.is-locked {
    border: 1px dashed var(--bp-border-strong);
    background: transparent;
    color: var(--bp-text-muted);

    .pp-ach-title-icon {
        background: var(--bp-fill);
        color: var(--bp-text-faint);
    }
}

/* ── Zeilen ── */
.pp-ach-list {
    overflow: hidden;
    border: 1px solid var(--bp-border);
    border-radius: 16px;
    background: var(--bp-surface);
}
.pp-ach-row {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 58px;
    padding: 9px 12px;
    border: none;
    background: none;
}
.pp-ach-row + .pp-ach-row {
    border-top: 1px solid var(--bp-border);
}
.pp-ach-row-main {
    flex: 1;
    min-width: 0;
}
.pp-ach-label {
    display: block;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
}
.pp-ach-row.is-locked .pp-ach-label {
    color: var(--bp-text-muted);
}
.pp-ach-caption {
    display: block;
    font-size: 12px;
    color: var(--bp-text-muted);
}
.pp-ach-progress {
    flex-shrink: 0;
    width: 72px;
    height: 4px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--bp-fill-strong);

    span {
        display: block;
        height: 100%;
        border-radius: 2px;
        background: var(--bp-text-subtle);
    }
}

.pp-ach-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    font-size: 17px;

    .material-icons {
        font-size: 18px;
    }
}
.pp-ach-icon--large {
    width: 60px;
    height: 60px;
    margin-bottom: 4px;
    font-size: 28px;
}
.pp-ach-icon--title { background: var(--bp-gold-weak); }
.pp-ach-icon--performance { background: var(--bp-primary-weak); }
.pp-ach-icon--milestone { background: var(--secondary-color-weak); }
.pp-ach-icon.is-locked { background: var(--bp-fill); color: var(--bp-text-faint); }
.pp-ach-icon--large.is-locked { filter: grayscale(1); }

/* ── Dialog ── */
.pp-badge-detail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding-top: 16px;
    text-align: center;
}
.pp-badge-detail-label {
    font-size: 17px;
    font-weight: 800;
}
.pp-badge-detail-text {
    font-size: 13px;
    color: var(--bp-text);
}
.pp-badge-detail-meta {
    font-size: 12px;
    color: var(--bp-text-muted);
}
.pp-badge-detail-holders {
    width: 100%;
    margin-top: 10px;
    padding-top: 12px;
    border-top: 1px solid var(--bp-border);
    font-size: 13px;
}
.pp-badge-holders-skeleton {
    height: 12px;
    margin: 4px auto 0;
    border-radius: 6px;
}
.pp-badge-holders-skeleton + .pp-badge-holders-skeleton {
    margin-top: 8px;
}
</style>
