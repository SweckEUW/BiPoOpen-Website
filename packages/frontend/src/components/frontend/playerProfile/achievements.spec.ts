import { describe, expect, it } from 'vitest';
import { KNECHT_FORMATIONS } from '@/components/frontend/biPoKnecht/knechtFormations';
import { getAchievementCounts, getNegativeRecordBadges, getRecordBadges } from './achievements';
import { getRecordRank } from './playerRecords';

const badge = (id: string, extra: Partial<PlayerBadge> = {}): PlayerBadge => ({
    id, group: 'milestone', icon: '', emoji: '', label: id, caption: '', description: '', date: null, time: 0, ...extra,
});
const record = (id: string, held: boolean, own = 1, best = 1, minimum?: { count: number; target: number; unit: string }) =>
    badge(id, { group: 'record', locked: !held, record: { own, best, holders: ['X'], unit: '', until: null, rank: null, minimum } });
const formations = (...counts: number[]) => KNECHT_FORMATIONS.map((formation, i) => ({ formation, count: counts[i] ?? 0 }));

describe('Erfolge', () => {
    it('zaehlt je Stufen-Reihe nur die hoechste erreichte und die naechste offene', () => {
        const badges = [badge('a', { tier: 't' }), badge('b', { tier: 't' }), badge('c', { tier: 't', locked: true }), record('r', true), record('s', false)];
        expect(getAchievementCounts(badges, formations(2, 0, 1))).toEqual({
            badges: { unlocked: 1, total: 2 }, formations: { unlocked: 2, total: KNECHT_FORMATIONS.length }, records: { unlocked: 1, total: 2 },
        });
    });

    it('stellt gehaltene Rekorde nach oben und laesst den Rest in fester Reihenfolge', () => {
        const badges = [record('a', false), { ...record('b', false), former: true }, record('c', true), record('d', false)];
        expect(getRecordBadges(badges).map(entry => entry.id)).toEqual(['c', 'a', 'b', 'd']);
    });

    it('fuehrt Negativ-Rekorde extra und zaehlt sie nicht als Erfolg', () => {
        const negative = record('airball-rate', true);
        negative.record!.negative = true;
        const badges = [record('a', true), negative];
        expect(getRecordBadges(badges).map(entry => entry.id)).toEqual(['a']);
        expect(getNegativeRecordBadges(badges).map(entry => entry.id)).toEqual(['airball-rate']);
        expect(getAchievementCounts(badges, []).records).toEqual({ unlocked: 1, total: 1 });
    });
});

describe('getRecordRank', () => {
    const history = { value: 9, reigns: [], values: [9, 9, 7, 7, 3] };
    it('gibt Platz 1 nur dem Rekordhalter', () => {
        expect(getRecordRank('most-wins', { value: 9, count: 0 }, history, true)).toBe(1);
        expect(getRecordRank('most-wins', { value: 9, count: 0 }, history, false)).toBe(2);
        expect(getRecordRank('most-wins', { value: 7, count: 0 }, history, false)).toBe(3);
        expect(getRecordRank('most-wins', { value: 0, count: 0 }, history, false)).toBeNull();
        expect(getRecordRank('best-winrate', { value: 7, count: 49 }, history, false)).toBeNull();
    });
});
