export type GameLocation = { name: string; address?: string; lat: number; lng: number; approx?: boolean };

const isCoordinate = (value: unknown, max: number): value is number =>
    typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= max;

// Nachkommastellen: 5 = auf etwa 1 m, 2 = auf etwa 1 km
const round = (value: number, digits: number) => Number(value.toFixed(digits));

// Ort aus der Anfrage. Ungueltige Angaben fallen weg, das Spiel wird dann ohne Ort gespeichert.
export const cleanLocation = (raw: any): GameLocation | undefined => {
    const name = typeof raw?.name === 'string' ? raw.name.trim().slice(0, 80) : '';
    if (!name || !isCoordinate(raw.lat, 90) || !isCoordinate(raw.lng, 180)) return undefined;

    const approx = raw.approx === true;
    const digits = approx ? 2 : 5;
    const address = typeof raw.address === 'string' ? raw.address.trim().slice(0, 160) : '';
    return {
        name,
        ...(address && { address }),
        lat: round(raw.lat, digits),
        lng: round(raw.lng, digits),
        ...(approx && { approx }),
    };
};

// Aenderungen an einem Spiel: location pruefen, null entfernt den Ort, ohne Angabe bleibt er wie er ist
export const withCleanLocation = (body: any) =>
    body && 'location' in body ? { ...body, location: cleanLocation(body.location) ?? null } : body;
