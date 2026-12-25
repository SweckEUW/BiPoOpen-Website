import type { Place } from './places';

// Satellitenbilder von Esri (ohne Schluessel), Beschriftung und Strassen als eigene Ebenen darueber
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
export const getTileUrl = (service: string) => `${ESRI}/${service}/MapServer/tile/{z}/{y}/{x}`;
export const MAP_CREDIT = 'Satellitenbilder: Esri, Maxar, Earthstar Geographics';

// ─── Standbild fuer Kacheln (Startseite, Profil): ein einziges Bild statt der ganzen Kartenbibliothek ───
const EARTH_RADIUS = 6378137;
const IMAGE_WIDTH = 900;
const IMAGE_HEIGHT = 375;
export const IMAGE_RATIO = IMAGE_WIDTH / IMAGE_HEIGHT;
// Mindestbreite des Ausschnitts in Metern (Web Mercator), damit ein einzelner Ort nicht nur ein Dach zeigt
const MIN_WIDTH = 2600;
// Anteil des Bildes, in dem die Orte liegen, darum herum bleibt Rand fuer die Waerme-Flecken
const INNER = 0.65;

const toMercator = ({ lat, lng }: { lat: number; lng: number }) => ({
    x: EARTH_RADIUS * lng * Math.PI / 180,
    y: EARTH_RADIUS * Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)),
});

export const getStaticMap = (places: Place[]) => {
    const points = places.map(toMercator);
    const xs = points.map(point => point.x);
    const ys = points.map(point => point.y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const width = Math.max(MIN_WIDTH, (maxX - minX) / INNER, (maxY - minY) / INNER * IMAGE_RATIO);
    const height = width / IMAGE_RATIO;
    const left = (minX + maxX) / 2 - width / 2;
    const bottom = (minY + maxY) / 2 - height / 2;
    const bbox = [left, bottom, left + width, bottom + height].map(Math.round).join(',');

    return {
        url: `${ESRI}/World_Imagery/MapServer/export?bbox=${bbox}&bboxSR=3857&imageSR=3857&size=${IMAGE_WIDTH},${IMAGE_HEIGHT}&format=jpg&f=image`,
        // Lage der Orte im Bild in Prozent
        points: points.map((point, index) => ({
            place: places[index],
            left: (point.x - left) / width * 100,
            top: (1 - (point.y - bottom) / height) * 100,
        })),
    };
};
