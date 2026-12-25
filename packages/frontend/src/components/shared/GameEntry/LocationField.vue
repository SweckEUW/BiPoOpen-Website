<template>
    <!-- Ort des Spiels: wird ermittelt und steht als Zeile da, "Ändern" klappt die Auswahl auf -->
    <div class="LocationField">
        <div class="lf-row">
            <span class="lf-icon"><i class="pi" :class="detecting ? 'pi-spin pi-spinner' : 'pi-map-marker'"></i></span>
            <div class="lf-text" aria-live="polite">
                <div class="lf-name" :class="{ 'lf-name--empty': !location }">{{ title }}</div>
                <div v-if="subtitle" class="lf-subtitle">{{ subtitle }}</div>
            </div>
            <button type="button" class="lf-change" :aria-expanded="isOpen" @click="toggle">{{ isOpen ? 'Fertig' : location ? 'Ändern' : 'Wählen' }}</button>
        </div>

        <div v-if="isOpen" class="lf-panel">
            <div class="lf-search">
                <i class="pi pi-search"></i>
                <input
                    :value="query"
                    @input="onInput(($event.target as HTMLInputElement).value)"
                    type="search"
                    placeholder="Kneipe oder Adresse suchen …"
                    aria-label="Ort suchen"
                    autocomplete="off"
                    enterkeyhint="search"
                />
            </div>

            <!-- Treffer -->
            <template v-if="query.trim().length >= MIN_QUERY">
                <button v-for="result in results" :key="`${result.name}|${result.address}`" type="button" class="lf-option" @click="choose(result)">
                    <i class="pi pi-map-marker"></i>
                    <span class="lf-option-text"><b>{{ result.name }}</b><small v-if="result.address">{{ result.address }}</small></span>
                </button>
                <div v-if="!results.length" class="lf-hint">{{ searching ? 'Suche …' : searchFailed ? 'Suche gerade nicht erreichbar' : 'Nichts gefunden' }}</div>
            </template>

            <template v-else>
                <!-- Eigener Name fuer einen genauen Ort, feste Orte behalten ihren -->
                <label v-if="canRename" class="lf-rename">
                    <span>Name</span>
                    <input :value="location!.name" type="text" maxlength="60" autocomplete="off" @change="rename(($event.target as HTMLInputElement).value)" />
                </label>
                <button v-if="canUseExact" type="button" class="lf-option" :disabled="detecting" @click="useExact">
                    <i class="pi pi-home"></i>
                    <span class="lf-option-text"><b>Genaue Adresse verwenden</b><small>Für alle auf der Karte sichtbar</small></span>
                </button>
                <button type="button" class="lf-option" :disabled="detecting" @click="detectNow(true)">
                    <i class="pi pi-compass"></i>
                    <span class="lf-option-text"><b>Aktueller Standort</b><small>Fester Ort in der Nähe, sonst nur der Ortsteil</small></span>
                </button>
                <button v-for="place in FIXED_PLACES" :key="place.name" type="button" class="lf-option" @click="choose(toGameLocation(place))">
                    <i class="pi pi-star"></i>
                    <span class="lf-option-text"><b>{{ place.name }}</b><small>{{ place.address }}</small></span>
                </button>
                <button v-if="location" type="button" class="lf-option" @click="choose(null)">
                    <i class="pi pi-times"></i>
                    <span class="lf-option-text"><b>Ohne Ort speichern</b></span>
                </button>
            </template>
            <a class="lf-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">Adressen © OpenStreetMap</a>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { FIXED_PLACES } from '@/components/frontend/places/fixedPlaces';
import { findFixedPlace, resolveLocation, toGameLocation } from '@/components/frontend/places/places';
import { getExactLocation, searchLocations } from '@/components/frontend/places/geocoding';
import { getCurrentPosition, toLocation, type Position } from '@/components/frontend/places/currentPosition';

// detect: beim Oeffnen gleich den Standort ermitteln (neue Spiele)
const props = defineProps<{ detect?: boolean }>();
const location = defineModel<GameLocation | null>({ default: null });

const MIN_QUERY = 3;
const SEARCH_DELAY_MS = 400;
const SETTLE_MS = 3000;

const isOpen = ref(false);
const toggle = () => {
    isOpen.value = !isOpen.value;
    query.value = '';
};

// ─── Anzeige ───
const problem = ref('');
const shown = computed(() => location.value && resolveLocation(location.value));
const title = computed(() => shown.value?.name ?? (detecting.value ? 'Standort wird ermittelt …' : 'Kein Ort'));
const subtitle = computed(() => {
    if (!shown.value) return detecting.value ? '' : problem.value || 'Wo wird gespielt?';
    if (shown.value.approx) return [shown.value.address, 'nur ungefähr'].filter(Boolean).join(' · ');
    return shown.value.address ?? '';
});

// ─── Standort ermitteln ───
const detecting = ref(false);
const position = shallowRef<Position | null>(null);
let pending: Promise<void> = Promise.resolve();
// Zaehlt jede Wahl: eine spaete Antwort ueberschreibt nichts, was inzwischen von Hand gewaehlt wurde
let choice = 0;

const run = (getLocation: () => Promise<GameLocation | null>) => {
    const current = ++choice;
    detecting.value = true;
    problem.value = '';
    pending = (async () => {
        try {
            const found = await getLocation();
            if (current !== choice) return;
            if (found) location.value = found;
            else problem.value = 'Standort nicht gefunden';
        } catch (error) {
            if (current === choice) problem.value = error === 'denied' ? 'Standort ist im Browser nicht erlaubt' : 'Standort nicht gefunden';
        } finally {
            if (current === choice) detecting.value = false;
        }
    })();
};

const detectNow = (close = false) => {
    if (close) isOpen.value = false;
    run(async () => {
        position.value = await getCurrentPosition();
        return toLocation(position.value);
    });
};

const useExact = () => {
    const { lat, lng } = position.value!;
    isOpen.value = false;
    run(() => getExactLocation(lat, lng));
};
const canUseExact = computed(() => !!position.value && !!location.value?.approx);

onMounted(() => { if (props.detect && !location.value) detectNow(); });

// Vor dem Speichern: laeuft die Ermittlung noch, kurz darauf warten
const settle = () => Promise.race([pending, new Promise<void>(resolve => setTimeout(resolve, SETTLE_MS))]);
defineExpose({ settle });

// ─── Auswahl ───
const choose = (value: GameLocation | null) => {
    choice++;
    detecting.value = false;
    problem.value = '';
    location.value = value;
    query.value = '';
    isOpen.value = false;
};

const canRename = computed(() => !!location.value && !location.value.approx && !findFixedPlace(location.value));
const rename = (name: string) => {
    if (location.value && name.trim()) location.value = { ...location.value, name: name.trim() };
};

// ─── Suche ───
const query = ref('');
const results = shallowRef<GameLocation[]>([]);
const searching = ref(false);
const searchFailed = ref(false);
let timer: ReturnType<typeof setTimeout> | undefined;
let controller: AbortController | undefined;

const onInput = (text: string) => {
    query.value = text;
    clearTimeout(timer);
    controller?.abort();
    results.value = [];
    searchFailed.value = false;
    searching.value = text.trim().length >= MIN_QUERY;
    if (!searching.value) return;
    timer = setTimeout(async () => {
        const request = controller = new AbortController();
        // Feste Orte findet man auch ueber ihren Kurznamen
        const needle = text.trim().toLowerCase();
        const fixed = FIXED_PLACES.filter(place => place.name.toLowerCase().includes(needle)).map(toGameLocation);
        results.value = fixed;
        try {
            const found = await searchLocations(text.trim(), request.signal);
            if (!request.signal.aborted) results.value = [...fixed, ...found];
        } catch {
            if (!request.signal.aborted) searchFailed.value = true;
        } finally {
            if (!request.signal.aborted) searching.value = false;
        }
    }, SEARCH_DELAY_MS);
};
onBeforeUnmount(() => {
    choice++;
    clearTimeout(timer);
    controller?.abort();
});
</script>

<style scoped>
.LocationField{
    padding: 10px 12px;
    border: 1px solid var(--bp-border);
    border-radius: 16px;
    background: var(--bp-surface);
    color: var(--bp-text-strong);
}
.lf-row{
    display: flex;
    align-items: center;
    gap: 10px;
}
.lf-icon{
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--bp-primary-weak);
    color: var(--main-color);
}
.lf-text{
    flex: 1;
    min-width: 0;
    overflow-wrap: anywhere;
}
.lf-name{
    font-size: 15px;
    font-weight: 700;
    line-height: 1.25;
}
.lf-name--empty{
    color: var(--bp-text-muted);
}
.lf-subtitle{
    font-size: 12px;
    color: var(--bp-text-muted);
}
.lf-change{
    flex-shrink: 0;
    min-height: 36px;
    padding: 0 12px;
    border: none;
    border-radius: 999px;
    background: var(--bp-fill);
    color: var(--bp-text-strong);
    font: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}
.lf-panel{
    display: flex;
    flex-direction: column;
    margin-top: 10px;
}
.lf-search{
    display: flex;
    align-items: center;
    gap: 10px;
    height: 42px;
    margin-bottom: 4px;
    padding: 0 12px;
    border: 1px solid var(--bp-border-strong);
    border-radius: 12px;
}
.lf-search:focus-within{
    border-color: var(--main-color);
}
.lf-search .pi{
    font-size: 14px;
    color: var(--bp-text-subtle);
}
.lf-search input,
.lf-rename input{
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--bp-text-strong);
    /* 16px: iOS zoomt beim Fokus sonst in die Seite */
    font-size: 16px;
}
.lf-rename{
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 44px;
    padding: 0 4px;
    border-bottom: 1px solid var(--bp-border);
    font-size: 13px;
    color: var(--bp-text-muted);
}
.lf-option{
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    padding: 6px 4px;
    border: none;
    border-bottom: 1px solid var(--bp-border);
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
.lf-option:hover:not(:disabled){
    background: var(--bp-fill-soft);
}
.lf-option:disabled{
    opacity: .5;
}
.lf-option .pi{
    width: 18px;
    text-align: center;
    color: var(--bp-text-subtle);
}
.lf-option-text{
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    font-size: 14px;
    overflow-wrap: anywhere;
}
.lf-option-text small{
    font-size: 12px;
    color: var(--bp-text-muted);
}
.lf-hint{
    padding: 14px 4px;
    font-size: 14px;
    color: var(--bp-text-muted);
}
.lf-credit{
    margin-top: 8px;
    font-size: 11px;
    color: var(--bp-text-muted);
    text-decoration: none;
}
</style>
