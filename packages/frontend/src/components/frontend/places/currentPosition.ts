import { findFixedPlace, toGameLocation } from './places';
import { getApproxLocation } from './geocoding';

// Standort des Handys. Der Browser fragt beim ersten Mal nach der Erlaubnis.

export type Position = { lat: number; lng: number; accuracy: number };
export type PositionError = 'denied' | 'unavailable';

// Im Haus ist GPS ungenau: so viele Meter darf die gemeldete Ungenauigkeit einen festen Ort zusaetzlich entfernt sein
const MAX_TOLERANCE = 100;

export const getCurrentPosition = (): Promise<Position> => new Promise((resolve, reject: (reason: PositionError) => void) => {
    if (!('geolocation' in navigator)) return reject('unavailable');
    navigator.geolocation.getCurrentPosition(
        ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
        error => reject(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
});

// Fester Ort in der Naehe, sonst der Ortsteil
export const toLocation = async (position: Position): Promise<GameLocation | null> => {
    const fixed = findFixedPlace(position, Math.min(position.accuracy, MAX_TOLERANCE));
    return fixed ? toGameLocation(fixed) : getApproxLocation(position.lat, position.lng);
};
