import { describe, expect, it } from 'vitest';
import { replay } from '../biPoKnecht/knechtEngine';
import { createMockGame } from './streamMock';

describe('Beispiel-Livestream', () => {
    it('ist ein regelkonformes, laufendes Spiel', () => {
        const game = createMockGame();
        const { state, error } = replay({ playerCounts: [2, 2], startTeamIndex: 0 }, game.actions);
        expect(error).toBeNull();
        expect(state.status).toBe('playing');
    });
});
