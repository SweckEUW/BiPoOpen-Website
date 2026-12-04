// Die 12 Spielertypen von Folie 10 (Design: "Alle 12 Spielertypen" und "Regeln und Priorität"), Farben und Texte wie im Entwurf.
// Reihenfolge = Prioritaet: zuerst die seltenen (Legende, Dominator), danach gewinnt bei Gleichstand der weiter oben.
// Welcher Typ jemand ist, rechnet wrappedStats.ts (getPlayerType) aus.

export type WrappedTypeKey = 'legend' | 'dominator' | 'broom' | 'comeback' | 'fox' | 'sniper' | 'inseparable' | 'teamplayer'
    | 'marathon' | 'opportunist' | 'nightOwl' | 'unlucky';
export type WrappedCardStat = 'games' | 'elo' | 'wins' | 'hits' | 'clutch' | 'partner';

export type WrappedType = {
    key: WrappedTypeKey;
    rare: boolean;
    icon: string;
    article: 'DER' | 'DIE' | 'DAS' | '';
    // ­: Trennstelle, falls das Wort nicht auf die Karte passt
    title: string;
    titleSize: number;
    plainTitle: string;     // "Der Marathonläufer" ohne Artikel
    color: string;
    ink: string;
    rim: string;            // Rand der Karte
    fill: string;           // Innenflaeche
    highlight: WrappedCardStat | null;
    rule: string;
};

const rim = (stops: string) => `linear-gradient(160deg, ${stops})`;
const t = (type: Omit<WrappedType, 'rim' | 'fill'> & { rim: string; fill: string }): WrappedType => ({ ...type, rim: rim(type.rim), fill: rim(type.fill) });

export const WRAPPED_TYPES: WrappedType[] = [
    t({
        key: 'legend', rare: true, icon: '👑', article: 'DIE', title: 'LEGENDE', titleSize: 30, plainTitle: 'Legende',
        color: '#F3CF6B', ink: '#2E2003',
        rim: '#FFF6D6 0%, #F3CF6B 40%, #A87A12 75%, #F3CF6B 100%', fill: '#FBE3A0 0%, #F3CF6B 55%, #E0B23A 100%',
        highlight: null, rule: 'Mindestens zwei der drei großen Titel im Jahr: BiPo Open, Liga-Meister, Platz 1 der Weltrangliste am Jahresende.',
    }),
    t({
        key: 'dominator', rare: true, icon: '💎', article: 'DER', title: 'DOMINATOR', titleSize: 30, plainTitle: 'Dominator',
        color: '#BFE3FF', ink: '#0B2340',
        rim: '#F2FAFF 0%, #BFE3FF 40%, #4E7FB8 75%, #BFE3FF 100%', fill: '#D8EEFF 0%, #BFE3FF 55%, #93C4EE 100%',
        highlight: 'wins', rule: 'Siegquote ab 75 % bei mindestens 100 Spielen im Jahr.',
    }),
    t({
        key: 'broom', rare: false, icon: '🧹', article: 'DER', title: 'BESEN', titleSize: 30, plainTitle: 'Besen',
        color: '#7FA6FF', ink: '#0B1F52',
        rim: '#E8EFFF 0%, #7FA6FF 40%, #2F5BC9 75%, #7FA6FF 100%', fill: '#C6D6FF 0%, #7FA6FF 55%, #5C88F0 100%',
        highlight: null, rule: 'Der höchste Anteil an Siegen zu null, also ohne einen Treffer des Gegners. Ab 20 Spielen.',
    }),
    t({
        key: 'comeback', rare: false, icon: '🔄', article: 'DAS', title: 'COMEBACK-KID', titleSize: 30, plainTitle: 'Comeback-Kid',
        color: '#FFA766', ink: '#4A2306',
        rim: '#FFEEDF 0%, #FFA766 40%, #C9661F 75%, #FFA766 100%', fill: '#FFD3AE 0%, #FFA766 55%, #F28A3C 100%',
        highlight: 'clutch', rule: 'Der höchste Anteil an Siegen nach mindestens 3 Bechern Rückstand.',
    }),
    t({
        key: 'fox', rare: false, icon: '🦊', article: 'DER', title: 'TURNIER­FUCHS', titleSize: 30, plainTitle: 'Turnierfuchs',
        color: '#4FD8BA', ink: '#06392F',
        rim: '#E2FBF5 0%, #4FD8BA 40%, #16967A 75%, #4FD8BA 100%', fill: '#B5F1E3 0%, #4FD8BA 55%, #34C2A2 100%',
        highlight: null, rule: 'Der größte Vorsprung der Siegquote in Liga, Pokal und Turnier gegenüber offenen Spielen. Ab 10 Wettkampfspielen.',
    }),
    t({
        key: 'sniper', rare: false, icon: '🎯', article: 'DER', title: 'SCHARF­SCHÜTZE', titleSize: 30, plainTitle: 'Scharfschütze',
        color: '#FF8A96', ink: '#4A0F17',
        rim: '#FFE9EB 0%, #FF8A96 40%, #B32A3A 75%, #FF8A96 100%', fill: '#FFC7CD 0%, #FF8A96 55%, #E85A6A 100%',
        highlight: 'hits', rule: 'Die meisten Treffer pro Spiel. Ab 20 Spielen.',
    }),
    t({
        key: 'inseparable', rare: false, icon: '💞', article: '', title: 'UNZER­TRENNLICH', titleSize: 30, plainTitle: 'Unzertrennlich',
        color: '#E9C79C', ink: '#3D2A12',
        rim: '#FFF5E8 0%, #E9C79C 40%, #A87A45 75%, #E9C79C 100%', fill: '#F5E0C2 0%, #E9C79C 55%, #D6AA72 100%',
        highlight: 'partner', rule: 'Der höchste Anteil an Spielen mit immer demselben Partner. Ab 20 Spielen.',
    }),
    t({
        key: 'teamplayer', rare: false, icon: '🤝', article: 'DER', title: 'TEAM­PLAYER', titleSize: 30, plainTitle: 'Teamplayer',
        color: '#7ED6EA', ink: '#0C3A47',
        rim: '#E8FAFF 0%, #7ED6EA 40%, #2B8FA8 75%, #7ED6EA 100%', fill: '#BFEFFA 0%, #7ED6EA 55%, #55C2DA 100%',
        highlight: 'partner', rule: 'Die meisten verschiedenen Partner im Verhältnis zur Anzahl Spiele. Ab 20 Spielen.',
    }),
    t({
        key: 'marathon', rare: false, icon: '🏃', article: 'DER', title: 'MARATHON­LÄUFER', titleSize: 30, plainTitle: 'Marathonläufer',
        color: '#6EE7A0', ink: '#0C3A1E',
        rim: '#E9FFF1 0%, #6EE7A0 40%, #23905A 75%, #6EE7A0 100%', fill: '#C9F7DB 0%, #6EE7A0 55%, #3DBF7A 100%',
        highlight: 'games', rule: 'Die meisten Spiele im Jahr.',
    }),
    t({
        key: 'opportunist', rare: false, icon: '🦸', article: 'DER', title: 'GELEGEN­HEITSHELD', titleSize: 27, plainTitle: 'Gelegenheitsheld',
        color: '#C9EE7E', ink: '#24380A',
        rim: '#F6FFE6 0%, #C9EE7E 40%, #6E9E2A 75%, #C9EE7E 100%', fill: '#E2F7BC 0%, #C9EE7E 55%, #A2D652 100%',
        highlight: 'wins', rule: 'Weniger Spiele als der Durchschnitt, aber die beste Siegquote. Ab 10 Spielen.',
    }),
    t({
        key: 'nightOwl', rare: false, icon: '🌙', article: 'DER', title: 'NACHT­SCHWÄRMER', titleSize: 30, plainTitle: 'Nachtschwärmer',
        color: '#B9A3FF', ink: '#241052',
        rim: '#F2EDFF 0%, #B9A3FF 40%, #6E4FD6 75%, #B9A3FF 100%', fill: '#DCCFFF 0%, #B9A3FF 55%, #9B80F5 100%',
        highlight: null, rule: 'Der höchste Anteil an Spielen nach 22 Uhr. Ab 20 Spielen.',
    }),
    t({
        key: 'unlucky', rare: false, icon: '🍀', article: 'DER', title: 'PECH­VOGEL', titleSize: 30, plainTitle: 'Pechvogel',
        color: '#FF9CCF', ink: '#4A0B2C',
        rim: '#FFEAF5 0%, #FF9CCF 40%, #C23D86 75%, #FF9CCF 100%', fill: '#FFC9E4 0%, #FF9CCF 55%, #F06AAE 100%',
        highlight: null, rule: 'Der höchste Anteil an Niederlagen mit genau einem Becher Unterschied. Ab 20 Spielen.',
    }),
];

export const getWrappedType = (key: WrappedTypeKey) => WRAPPED_TYPES.find(type => type.key === key)!;

// "Die Legende", "Der Besen", "Unzertrennlich"
export const getTypeLabel = (type: WrappedType) =>
    type.article ? `${type.article.charAt(0)}${type.article.slice(1).toLowerCase()} ${type.plainTitle}` : type.plainTitle;

export const CARD_STATS: { key: WrappedCardStat; label: string }[] = [
    { key: 'games', label: 'SPIELE' },
    { key: 'elo', label: 'ELO' },
    { key: 'wins', label: 'SIEGE' },
    { key: 'hits', label: 'TREFFER' },
    { key: 'clutch', label: 'CLUTCH' },
    { key: 'partner', label: 'PARTNER' },
];
