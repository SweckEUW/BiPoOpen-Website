import { CUP_COUNT } from './knechtEngine';

// Benannte Formationen der noch stehenden Becher. Sobald nach einer Aktion genau diese Becher stehen,
// zeigt der Knecht eine Animation. Gespiegelte Formationen zaehlen automatisch mit.
//
// Becher-Nummern aus Sicht des Werfers (Nummer = Index in der Engine + 1):
//
//        7   8   9   10      hinten
//          4   5   6
//            2   3
//              1             vorne (Spitze)
//
// Namen einfach hier aendern oder neue Zeilen ergaenzen.

export type FormationEffect = 'wall' | 'donut' | 'hole' | 'towers' | 'stripe' | 'pop' | 'eye' | 'spin' | 'diamond';

export type KnechtFormation = {
    name: string;
    cups: number[];             // stehende Becher (Nummern 1-10)
    effect: FormationEffect;    // Zusatzeffekt der Animation
    onlyByThrows?: boolean;     // zaehlt nur, wenn Wuerfe sie stehen lassen, nicht wenn ein Re-Rack sie aufstellt
};

// [Farbe, dunkler Ton] der Animation und des Bilds
export const FORMATION_COLORS: Record<FormationEffect, [string, string]> = {
    wall: ['#8B5E3C', '#3B2414'],
    donut: ['#F27BAA', '#7A2848'],
    hole: ['#8E4EC6', '#3A1260'],
    towers: ['#2EA3C7', '#0B4A5E'],
    stripe: ['#1F8A70', '#0A3D31'],
    pop: ['#E5484D', '#7A1418'],
    eye: ['#C1121F', '#1A0004'],
    spin: ['#5B6B7A', '#1F262E'],
    diamond: ['#3E63DD', '#14215A'],
};

// Hintergrund hinter dem Bild einer Formation (die Becher haben weisse Raender)
export const getFormationTileStyle = ({ effect }: KnechtFormation) => {
    const [color, dark] = FORMATION_COLORS[effect];
    return { background: `radial-gradient(circle at 50% 45%, color-mix(in srgb, ${color} 60%, ${dark}) 0%, ${dark} 100%)` };
};

const allExcept = (...missing: number[]) => Array.from({ length: CUP_COUNT }, (_, i) => i + 1).filter(cup => !missing.includes(cup));

export const KNECHT_FORMATIONS: KnechtFormation[] = [
    { name: 'Berliner Mauer', cups: [7, 8, 9, 10], effect: 'wall' },
    { name: 'Donut', cups: [2, 3, 4, 6, 8, 9], effect: 'donut' },
    { name: 'Arschlochbecher', cups: allExcept(5), effect: 'hole' },
    { name: 'Twin Towers', cups: [2, 3], effect: 'towers' },
    { name: 'Schneise', cups: allExcept(3, 5, 8), effect: 'stripe' },
    { name: 'Friedrich März', cups: allExcept(2, 3, 5), effect: 'pop' },
    { name: 'Sharingan', cups: [1, 3, 4, 7, 9, 10], effect: 'eye' },     // gespiegelt: 1 2 6 7 8 10
    { name: 'Bierpong Swastika', cups: [1, 3, 4, 5, 7, 9, 10], effect: 'spin' },  // Sharingan + 5, Windmuehle mit drei Fluegeln
    // Raute aus 1 2 3 5. Genau so stellt der Re-Rack 4 Becher auf: dann zaehlt sie nicht
    { name: 'Merkel-Route', cups: [1, 2, 3, 5], effect: 'diamond', onlyByThrows: true },
];

// Spiegelung links <-> rechts aus Sicht des Werfers
const MIRROR: Record<number, number> = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };

const key = (cups: number[]) => [...cups].sort((a, b) => a - b).join(',');

const FORMATION_BY_KEY = new Map<string, KnechtFormation>();
KNECHT_FORMATIONS.forEach(formation => {
    FORMATION_BY_KEY.set(key(formation.cups), formation);
    const mirrored = key(formation.cups.map(cup => MIRROR[cup]));
    if (!FORMATION_BY_KEY.has(mirrored)) FORMATION_BY_KEY.set(mirrored, { ...formation, cups: formation.cups.map(cup => MIRROR[cup]) });
});

// Stehende Becher als Engine-Indizes (0-9) -> passende Formation oder null
export const findFormation = (standingIndices: number[]): KnechtFormation | null =>
    FORMATION_BY_KEY.get(key(standingIndices.map(index => index + 1))) ?? null;

export const cupNumber = (index: number) => index + 1;
