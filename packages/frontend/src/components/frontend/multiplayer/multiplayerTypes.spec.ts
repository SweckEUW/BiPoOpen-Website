import { describe, expect, it } from 'vitest';
import { cleanCode, isCode, isGameCode, isLobbyCode } from './multiplayerTypes';

describe('Mehrspieler: PIN vom anderen Handy', () => {
    it('unterscheidet Lobby und laufendes Spiel', () => {
        expect(isLobbyCode('4711')).toBe(true);
        expect(isGameCode('4711')).toBe(false);
        expect(isGameCode('K7PXM')).toBe(true);
        expect(isGameCode('23456')).toBe(true);
    });

    it('nimmt nur vollstaendige PINs an', () => {
        ['', '471', 'K7PX'].forEach(code => expect(isCode(code)).toBe(false));
    });

    it('raeumt die Eingabe auf', () => {
        expect(cleanCode(' k7p-xm9')).toBe('K7PXM');
    });
});
