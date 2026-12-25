<template>
    <div class="PlaceMap">
        <div ref="container" class="pm-map"></div>
        <div v-if="failed" class="pm-failed">Die Karte lässt sich auf diesem Gerät nicht anzeigen.</div>
    </div>
</template>

<script setup lang="ts">
/**
 * Satellitenkarte mit Heatmap und einem Marker je Ort. MapLibre wird erst hier geladen (eigener Chunk).
 * padding: Pixel, die Kopfzeile und Panel verdecken, damit der gewaehlte Ort im freien Bereich landet.
 */
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { GeoJSONSource, Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { getFocusPlaces, getHeat, getPlaceLabel, type Place } from './places';
import { getTileUrl } from './mapView';

const props = defineProps<{ places: Place[]; selectedId: string | null; padding: MapPadding }>();
type MapPadding = { top: number; bottom: number; left: number; right: number };
const emit = defineEmits<{ select: [id: string | null] }>();

const PLACE_ZOOM = 16.5;
const APPROX_ZOOM = 13.5;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const container = ref<HTMLElement>();
const failed = ref(false);
let library: typeof import('maplibre-gl') | undefined;
let map: MapLibreMap | undefined;
let isDestroyed = false;

// ─── Heatmap ───
const getHeatData = () => ({
    type: 'FeatureCollection' as const,
    features: props.places.filter(place => place.games.length).map(place => ({
        type: 'Feature' as const,
        properties: { heat: getHeat(place, props.places) },
        geometry: { type: 'Point' as const, coordinates: [place.lng, place.lat] },
    })),
});

// ─── Marker ───
type PlaceMarker = { marker: Marker; element: HTMLButtonElement; label: HTMLElement };
const markers = new Map<string, PlaceMarker>();

const createMarker = (place: Place): PlaceMarker => {
    const element = document.createElement('button');
    element.type = 'button';
    element.addEventListener('click', (event) => {
        event.stopPropagation();
        emit('select', place.id);
    });
    const label = document.createElement('span');
    label.className = 'pm-label';
    const dot = document.createElement('span');
    dot.className = 'pm-dot';
    element.append(label, dot);
    const marker = new library!.Marker({ element, anchor: 'bottom', offset: [0, 7] }).setLngLat([place.lng, place.lat]).addTo(map!);
    return { marker, element, label };
};

const updateMarkers = () => {
    if (!map) return;
    const ids = new Set(props.places.map(place => place.id));
    markers.forEach(({ marker }, id) => {
        if (ids.has(id)) return;
        marker.remove();
        markers.delete(id);
    });
    props.places.forEach((place) => {
        let entry = markers.get(place.id);
        if (!entry) markers.set(place.id, entry = createMarker(place));
        const isLive = place.live.length > 0;
        entry.label.textContent = `${isLive ? 'LIVE · ' : ''}${getPlaceLabel(place)}`;
        entry.element.setAttribute('aria-label', `${getPlaceLabel(place)}, ${place.games.length} Spiele${isLive ? ', gerade live' : ''}`);
        entry.element.classList.add('pm-marker');
        entry.element.classList.toggle('pm-marker--live', isLive);
        entry.element.classList.toggle('pm-marker--selected', place.id === props.selectedId);
        entry.marker.setLngLat([place.lng, place.lat]);
    });
    updateLabels();
};

// Schilder, die sich ueberdecken wuerden, ausblenden: gewaehlt vor live vor meistgespielt. Auch Punkte zaehlen:
// kein Schild verdeckt den Punkt eines anderen Schilds. Punkte ohne Schild liegen unter den Schildern (z-index).
const updateLabels = () => {
    if (!map) return;
    const rank = (place: Place) => (place.id === props.selectedId ? 2 : 0) + (place.live.length ? 1 : 0);
    type Box = { left: number; right: number; top: number; bottom: number };
    const taken: Box[] = [];
    const isTaken = (box: Box) => taken.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top);
    [...props.places].sort((a, b) => rank(b) - rank(a) || b.games.length - a.games.length).forEach((place) => {
        const entry = markers.get(place.id);
        if (!entry) return;
        const { x, y } = map!.project([place.lng, place.lat]);
        const width = entry.label.offsetWidth / 2 + 4;
        const box = { left: x - width, right: x + width, top: y - 44, bottom: y - 8 };
        const dot = { left: x - 7, right: x + 7, top: y - 7, bottom: y + 7 };
        const overlaps = isTaken(box) || isTaken(dot);
        entry.element.classList.toggle('pm-marker--quiet', overlaps);
        if (!overlaps) taken.push(box, dot);
    });
};

// ─── Ausschnitt ───
// Erst nach dem ersten Laden der Spiele passend ausrichten, danach bewegt nur noch der Nutzer die Karte
let isFramed = false;
const showOverview = (animate: boolean) => {
    const focus = getFocusPlaces(props.places);
    if (!map || !focus.length) return;
    const bounds = new library!.LngLatBounds();
    focus.forEach(place => bounds.extend([place.lng, place.lat]));
    const { top, bottom, left, right } = props.padding;
    // Links und rechts mehr Rand fuer die Namensschilder
    const padding = { top: top + 50, bottom: bottom + 40, left: left + 80, right: right + 80 };
    map.fitBounds(bounds, { padding, maxZoom: 15.5, animate: animate && !reducedMotion });
};

// offset statt padding: padding merkt sich die Karte und wuerde es bei fitBounds doppelt rechnen
const flyTo = (point: { lat: number; lng: number }, zoom: number) => {
    const { left, right, top, bottom } = props.padding;
    map?.flyTo({ center: [point.lng, point.lat], zoom, offset: [(left - right) / 2, (top - bottom) / 2], duration: 1100, animate: !reducedMotion });
};

const showSelected = () => {
    const place = props.places.find(entry => entry.id === props.selectedId);
    if (place) flyTo(place, place.approx ? APPROX_ZOOM : PLACE_ZOOM);
    return !!place;
};

// Eigener Standort (Knopf auf der Seite)
let ownMarker: Marker | undefined;
const showPosition = (point: { lat: number; lng: number }) => {
    if (!map) return;
    ownMarker?.remove();
    const element = document.createElement('div');
    element.className = 'pm-own';
    ownMarker = new library!.Marker({ element }).setLngLat([point.lng, point.lat]).addTo(map);
    flyTo(point, 15);
};
defineExpose({ showPosition });

const tiles = (service: string) => ({ type: 'raster' as const, tiles: [getTileUrl(service)], tileSize: 256, maxzoom: 19 });

onMounted(async () => {
    try {
        library = await import('maplibre-gl');
        if (isDestroyed || !container.value) return;
        const start = getFocusPlaces(props.places)[0];
        map = new library.Map({
            container: container.value,
            center: start ? [start.lng, start.lat] : [8.3, 51.84],
            zoom: 13,
            maxZoom: 19,
            attributionControl: false,      // Quellenangabe steht auf der Seite, das Panel wuerde sie sonst verdecken
            dragRotate: false,
            pitchWithRotate: false,
            style: {
                version: 8,
                sources: {
                    satellite: tiles('World_Imagery'),
                    roads: tiles('Reference/World_Transportation'),
                    names: tiles('Reference/World_Boundaries_and_Places'),
                    // buffer: Flecken reichen weit ueber den Rand einer Kachel, sonst werden sie dort abgeschnitten
                    games: { type: 'geojson', data: getHeatData(), buffer: 256 },
                },
                layers: [
                    { id: 'satellite', type: 'raster', source: 'satellite' },
                    { id: 'roads', type: 'raster', source: 'roads', paint: { 'raster-opacity': 0.7 } },
                    { id: 'names', type: 'raster', source: 'names' },
                    {
                        id: 'heat',
                        type: 'heatmap',
                        source: 'games',
                        paint: {
                            'heatmap-weight': ['get', 'heat'],
                            // Ein einzelner Punkt erreicht hoechstens 0.4 Dichte: Faktor bringt den meistgespielten Ort auf 1
                            'heatmap-intensity': 2.5,
                            'heatmap-radius': ['interpolate', ['linear'], ['zoom'],
                                9, ['+', 8, ['*', 10, ['get', 'heat']]],
                                14, ['+', 20, ['*', 32, ['get', 'heat']]],
                                18, ['+', 60, ['*', 90, ['get', 'heat']]]],
                            'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'],
                                0, 'rgba(255, 220, 90, 0)',
                                0.15, 'rgba(255, 215, 80, 0.4)',
                                0.4, 'rgba(255, 165, 60, 0.65)',
                                0.7, 'rgba(255, 90, 60, 0.75)',
                                1, 'rgba(255, 35, 65, 0.85)'],
                            // Nah dran soll man das Haus sehen
                            'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 15, 1, 18, 0.45],
                        },
                    },
                ],
            },
        });
    } catch {
        failed.value = true;
        return;
    }
    map.touchZoomRotate.disableRotation();
    map.on('click', () => emit('select', null));
    map.on('move', updateLabels);
    updateMarkers();
    frame();
});

const frame = () => {
    if (isFramed || !map || !props.places.length) return;
    isFramed = true;
    if (!showSelected()) showOverview(false);
};

watch(() => props.places, () => {
    // Beim Laden des Stils gibt es die Quelle noch nicht, die Daten von dort sind dann schon aktuell genug fuer 'load'
    const update = () => (map?.getSource('games') as GeoJSONSource | undefined)?.setData(getHeatData());
    if (map?.isStyleLoaded()) update();
    else map?.once('load', update);
    updateMarkers();
    frame();
});
// Nach einer Auswahl aendert auch das Panel seine Hoehe: dann einmal nachruecken, danach gehoert die Karte dem Nutzer
let followsPanel = false;
const showChoice = () => { if (!showSelected()) showOverview(true); };
watch(() => props.selectedId, () => {
    updateMarkers();
    if (!isFramed) return;
    followsPanel = true;
    showChoice();
});
watch(() => props.padding, () => {
    if (!followsPanel) return;
    followsPanel = false;
    showChoice();
});

onBeforeUnmount(() => {
    isDestroyed = true;
    map?.remove();
});
</script>

<style scoped>
.PlaceMap,
.pm-map{
    width: 100%;
    height: 100%;
}
.PlaceMap{
    /* Eigene Ebene: die z-index der Marker gelten nur in der Karte, sonst laegen sie ueber dem Panel */
    isolation: isolate;
    background: #2e3a2d;
}
.pm-failed{
    position: absolute;
    top: 30%;
    width: 100%;
    padding: 20px;
    text-align: center;
    color: white;
}
</style>

<!-- Marker entstehen ausserhalb des Templates (MapLibre), daher ungescoped mit Praefix pm- -->
<style>
.pm-marker{
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.pm-label{
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--bp-surface);
    color: var(--bp-text-strong);
    box-shadow: 0 2px 8px rgba(0, 0, 0, .35);
    font-family: var(--bs-body-font-family);
    font-size: 12px;
    font-weight: 800;
    line-height: 1.3;
    white-space: nowrap;
}
.pm-dot{
    width: 14px;
    height: 14px;
    border: 2px solid white;
    border-radius: 50%;
    background: #1D1F23;
    box-shadow: 0 1px 4px rgba(0, 0, 0, .5);
}
.pm-marker--selected{ z-index: 2; }
.pm-marker--selected .pm-label{
    background: var(--main-color);
    color: white;
}
.pm-marker--selected .pm-dot{ background: var(--main-color); }
.pm-marker--live{ z-index: 3; }
.pm-marker--quiet{ z-index: 0; }
.pm-marker--quiet .pm-label{ visibility: hidden; }
.pm-marker--live .pm-label{
    background: #D92D3A;
    color: white;
}
.pm-marker--live .pm-dot{
    background: #E5484D;
    animation: pm-pulse 1.6s infinite;
}
.pm-own{
    width: 16px;
    height: 16px;
    border: 3px solid white;
    border-radius: 50%;
    background: #2F6FE4;
    box-shadow: 0 0 0 6px rgba(47, 111, 228, .3);
}
@keyframes pm-pulse{
    0%{ box-shadow: 0 0 0 0 rgba(229, 72, 77, .9); }
    70%{ box-shadow: 0 0 0 26px rgba(229, 72, 77, 0); }
    100%{ box-shadow: 0 0 0 0 rgba(229, 72, 77, 0); }
}
@media (prefers-reduced-motion: reduce){
    .pm-marker--live .pm-dot{ animation: none; box-shadow: 0 0 0 8px rgba(229, 72, 77, .45); }
}
</style>
