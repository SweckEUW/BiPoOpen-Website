<template>
    <!-- Rekorde im Erfolge-Drawer: Rekordhalter mit Wert, darunter der eigene Wert und Platz -->
    <template v-for="group in groups" :key="String(group.negative)">
        <div v-if="group.negative" class="pp-records-label">Negativ-Rekorde</div>
        <div class="pp-records" :class="{ 'is-negative': group.negative }">
            <div v-for="badge in group.records" :key="badge.id" class="pp-record" :class="{ 'is-current': !badge.locked }">
                <span class="pp-record-icon" aria-hidden="true">{{ badge.emoji }}</span>
                <div class="pp-record-main">
                    <div class="pp-record-label">{{ badge.label }} <small v-if="badge.record!.note">{{ badge.record!.note }}</small></div>
                    <div v-if="badge.locked || badge.record!.holders.length > 1" class="pp-record-holder">
                        <span class="pp-record-avatars">
                            <Avatar v-for="holder in badge.record!.holders" :key="holder" :name="holder" class="pp-record-avatar"/>
                        </span>
                        <!-- Mehrere Halter: jeder Name in einer eigenen Zeile -->
                        <span class="pp-record-names"><span v-for="holder in badge.record!.holders" :key="holder">{{ holder }}</span></span>
                    </div>
                </div>
                <div class="pp-record-value">
                    <b>{{ formatRecordValue(badge.record!.best, badge.record!.unit, badge.record!.total) }}</b>
                    <small v-if="!badge.locked"><span aria-hidden="true">{{ group.negative ? '🙈' : '👑' }}</span> dein Rekord</small>
                    <small v-else>{{ getOwnLine(badge) }}</small>
                </div>
            </div>
        </div>
    </template>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import Avatar from '@/components/shared/Avatar.vue';
import { getNegativeRecordBadges, getRecordBadges, isBelowMinimum } from './achievements';
import { formatRecordValue } from './BadgeRegistry';

const props = defineProps<{ badges: PlayerBadge[] }>();

// Negativ-Rekorde rot und immer ganz unten, auch wenn man sie haelt
const groups = computed(() => [
    { negative: false, records: getRecordBadges(props.badges) },
    { negative: true, records: getNegativeRecordBadges(props.badges) },
].filter(group => group.records.length));

const getOwnLine = (badge: PlayerBadge) => {
    const { own, best, unit, rank, minimum } = badge.record!;
    // Noch kein einziges Spiel bzw. kein Wurf: keine Quote
    if (minimum && !minimum.count) return 'du: –';
    if (isBelowMinimum(badge)) return `du: ${formatRecordValue(own, unit)} · ${minimum!.count}/${minimum!.target} ${minimum!.unit}`;
    // Gleich viel wie der Rekordhalter, der Rekord gehoert aber dem, der ihn zuerst erreicht hat
    if (own === best) return `du: ${formatRecordValue(own, unit)} · gleichauf`;
    return `du: ${formatRecordValue(own, unit)}${rank ? ` · Platz ${rank}` : ''}`;
};
</script>

<style scoped>
.pp-records {
    overflow: hidden;
    border: 1px solid var(--bp-border);
    border-radius: 16px;
    background: var(--bp-surface);
}
.pp-records-label {
    margin: 18px 0 8px;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--bp-primary-text);
}
.pp-record {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 58px;
    padding: 9px 12px;
}
.pp-record + .pp-record {
    border-top: 1px solid var(--bp-border);
}
.pp-record.is-current {
    background: var(--bp-gold-faint);
}
.pp-record-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--bp-fill);
    font-size: 17px;
}
.is-current .pp-record-icon {
    background: var(--bp-gold-weak);
}
.pp-record-main {
    flex: 1;
    min-width: 0;
}
.pp-record-label {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
    color: var(--bp-text-strong);

    small {
        display: block;
        font-size: 12px;
        font-weight: 500;
        color: var(--bp-text-muted);
    }
}
.pp-record-holder {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 3px;
    font-size: 12px;
    color: var(--bp-text-muted);
}
.pp-record-names {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.3;
}
.pp-record-avatars {
    display: flex;
    flex-shrink: 0;
}
/* Mehrere Halter ueberlappen leicht, wie die Spielerbilder im MatchElement */
.pp-record-avatar + .pp-record-avatar {
    margin-left: -6px;
    box-shadow: 0 0 0 2px var(--bp-surface);
}
.pp-record-avatar {
    flex-shrink: 0;
    width: 18px !important;
    height: 18px !important;
    font-size: 8px !important;
}
.pp-record-value {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    flex-shrink: 0;
    gap: 2px;
    line-height: 1.2;
    white-space: nowrap;

    b {
        font-size: 17px;
        font-weight: 800;
        color: var(--bp-text-strong);
        font-variant-numeric: tabular-nums;
    }
    small {
        font-size: 11px;
        color: var(--bp-text-muted);
    }
}
.is-current .pp-record-value small {
    font-weight: 700;
    color: var(--bp-gold);
}

/* ── Negativ-Rekorde ── */
.is-negative .pp-record {
    background: var(--bp-primary-faint);
}
.is-negative .pp-record-icon,
.is-negative .pp-record.is-current {
    background: var(--bp-primary-weak);
}
.is-negative .is-current .pp-record-value small {
    color: var(--bp-primary-text);
}
</style>
