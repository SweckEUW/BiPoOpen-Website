import type { PlayerFormation } from './playerFormations';

// Auswahl und Zaehler fuer die Erfolge im Spielerprofil (Zusammenfassung und Drawer). Rein, ohne Vue.

export type AchievementTab = 'records' | 'badges' | 'formations';

// Abzeichen ohne Rekorde. Stufen-Reihen: nur die hoechste erreichte und die naechste offene Stufe
export const getVisibleBadges = (badges: PlayerBadge[]) => badges.filter((badge, index) => {
    if (badge.group === 'record') return false;
    if (!badge.tier || badge.locked) return true;
    return !badges.some((other, otherIndex) => other.tier === badge.tier && !other.locked && otherIndex > index);
});

// Gehaltene Rekorde zuerst, sonst die Reihenfolge aus der BadgeRegistry. Negativ-Rekorde sind eine eigene Liste
const getRecords = (badges: PlayerBadge[], negative: boolean) => badges
    .filter(badge => badge.group === 'record' && badge.record && !!badge.record.negative === negative)
    .sort((a, b) => Number(!!a.locked) - Number(!!b.locked));

export const getRecordBadges = (badges: PlayerBadge[]) => getRecords(badges, false);
export const getNegativeRecordBadges = (badges: PlayerBadge[]) => getRecords(badges, true);

// Quote, fuer die noch Spiele bzw. Wuerfe fehlen: der Wert zaehlt noch nicht
export const isBelowMinimum = ({ record }: PlayerBadge) => !!record?.minimum && record.minimum.count < record.minimum.target;

export type AchievementCount = { unlocked: number; total: number };

export const getAchievementCounts = (badges: PlayerBadge[], formations: PlayerFormation[]): Record<AchievementTab, AchievementCount> => {
    const count = (list: PlayerBadge[]) => ({ unlocked: list.filter(badge => !badge.locked).length, total: list.length });
    return {
        badges: count(getVisibleBadges(badges)),
        formations: { unlocked: formations.filter(entry => entry.count > 0).length, total: formations.length },
        records: count(getRecordBadges(badges)),
    };
};
