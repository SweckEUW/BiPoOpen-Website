import type { LiveGame } from '@/components/frontend/biPoKnecht/knechtLive';
import type { ResultEntry } from '@/components/frontend/results/resultsUtil';
import { DEFAULT_RADIUS, FIXED_PLACES, type FixedPlace } from './fixedPlaces';

// Orte aus den Spielen ableiten: Kurzname fester Orte, Gruppierung fuer die Karte.

type Point = { lat: number; lng: number };

export type Place = {
    id: string;                 // eindeutiger Name, steht in der Adresse der Karte (/Karte?ort=Stammhaus)
    name: string;
    address?: string;
    lat: number;
    lng: number;
    approx: boolean;            // nur der Ortsteil bekannt
    games: ResultEntry[];       // neueste zuerst
    live: LiveGame[];           // laeuft hier gerade
};

// Genaue Orte, die naeher beieinander liegen, sind derselbe Ort (GPS schwankt im Haus um einige Meter)
const SAME_PLACE_METERS = 40;
// Ausschnitt der Karte: Orte rund um den meistgespielten, ein Urlaubsspiel soll nicht ganz Europa zeigen
const FOCUS_METERS = 25000;
// ... und einzelne Spiele am Stadtrand sollen die Orte in der Mitte nicht zusammenschieben
const FOCUS_SHARE = 0.9;

export const getDistance = (a: Point, b: Point) => {
    const rad = Math.PI / 180;
    const x = (b.lng - a.lng) * rad * Math.cos((a.lat + b.lat) / 2 * rad);
    const y = (b.lat - a.lat) * rad;
    return Math.hypot(x, y) * 6371000;
};

// Fester Ort an dieser Stelle. tolerance: zusaetzliche Meter, z.B. fuer ungenaues GPS
export const findFixedPlace = (point: Point, tolerance = 0, places: FixedPlace[] = FIXED_PLACES): FixedPlace | null => {
    const nearest = places
        .map(place => ({ place, distance: getDistance(point, place) }))
        .filter(({ place, distance }) => distance <= (place.radius ?? DEFAULT_RADIUS) + tolerance)
        .sort((a, b) => a.distance - b.distance)[0];
    return nearest?.place ?? null;
};

export const toGameLocation = ({ name, address, lat, lng }: FixedPlace): GameLocation => ({ name, address, lat, lng });

// So heisst der Ort in der App: feste Orte mit ihrem Kurznamen, sonst wie gespeichert
export const resolveLocation = (location: GameLocation): GameLocation => {
    const fixed = location.approx ? null : findFixedPlace(location);
    return fixed ? toGameLocation(fixed) : location;
};

export const getMatchLocation = (match: Match | undefined | null): GameLocation | null =>
    match?.location ? resolveLocation(match.location) : null;

const isSamePlace = (place: Place, location: GameLocation) => {
    if (place.approx !== !!location.approx) return false;
    // Ungefaehre Orte: gleicher Ortsteil. Entfernung zaehlt nicht, die Koordinaten sind auf 1 km gerundet
    if (place.approx) return place.name === location.name && place.address === location.address;
    return getDistance(place, location) <= SAME_PLACE_METERS;
};

// Alle Orte mit ihren Spielen, meistgespielte zuerst. Feste Orte sind immer dabei, auch noch ohne Spiel.
export const buildPlaces = (entries: ResultEntry[], liveGames: LiveGame[] = []): Place[] => {
    const places: Place[] = FIXED_PLACES.map(place => ({ ...toGameLocation(place), id: place.name, approx: false, games: [], live: [] }));

    const getPlace = (location: GameLocation) => {
        const existing = places.find(place => isSamePlace(place, location));
        if (existing) return existing;
        let id = location.name;
        for (let number = 2; places.some(place => place.id === id); number++) id = `${location.name} ${number}`;
        const place: Place = { ...location, id, approx: !!location.approx, games: [], live: [] };
        places.push(place);
        return place;
    };

    // Neueste zuerst: ein Ort traegt den Namen, unter dem er zuletzt eingetragen wurde
    [...entries].sort((a, b) => b.time - a.time).forEach((entry) => {
        const location = getMatchLocation(entry.match);
        if (location) getPlace(location).games.push(entry);
    });
    liveGames.forEach((game) => {
        const location = getMatchLocation(game.match);
        if (location) getPlace(location).live.push(game);
    });

    return places.sort((a, b) => b.games.length - a.games.length);
};

// Orte fuer den ersten Kartenausschnitt
export const getFocusPlaces = (places: Place[]) => {
    const played = places.filter(place => place.games.length || place.live.length);
    const candidates = played.length ? played : places;
    const nearby = candidates
        .map(place => ({ place, distance: getDistance(place, candidates[0]) }))
        .filter(({ distance }) => distance <= FOCUS_METERS)
        .sort((a, b) => a.distance - b.distance);
    // Von innen nach aussen, bis der Grossteil der Spiele im Bild ist. Live-Spiele sind immer dabei
    const enough = nearby.reduce((sum, { place }) => sum + place.games.length, 0) * FOCUS_SHARE;
    let shown = 0;
    return nearby.filter(({ place }) => {
        const isInside = shown < enough || !enough || place.live.length > 0;
        shown += place.games.length;
        return isInside;
    }).map(({ place }) => place);
};

// Beschriftung wie im Spiel: "Batenhorst (grob)"
export const getPlaceLabel = (place: { name: string; approx?: boolean }) => place.approx ? `${place.name} (grob)` : place.name;

// Waerme 0..1 fuer die Heatmap. Wurzel, damit kleine Orte neben dem Stammtisch sichtbar bleiben
export const getHeat = (place: Place, places: Place[]) => {
    const max = Math.max(1, ...places.map(entry => entry.games.length));
    return Math.sqrt(place.games.length / max);
};

export const formatGameCount = (count: number) => `${count.toLocaleString('de-DE')} ${count === 1 ? 'Spiel' : 'Spiele'}`;
