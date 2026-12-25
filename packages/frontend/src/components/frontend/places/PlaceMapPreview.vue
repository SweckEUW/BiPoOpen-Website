<template>
    <!-- Standbild der Karte mit Waerme-Flecken, live gespielte Orte pulsieren -->
    <div class="PlaceMapPreview" aria-hidden="true">
        <div v-if="map" class="mp-image" :style="{ aspectRatio: IMAGE_RATIO }">
            <img :src="map.url" alt="" loading="lazy" decoding="async" />
            <template v-for="point in map.points" :key="point.place.id">
                <span v-if="point.place.games.length" class="mp-heat" :style="{ left: `${point.left}%`, top: `${point.top}%`, width: `${5 + 6 * heatOf(point.place)}%`, opacity: 0.6 + 0.4 * heatOf(point.place) }"></span>
                <span v-if="point.place.live.length" class="mp-live" :style="{ left: `${point.left}%`, top: `${point.top}%` }"></span>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { getFocusPlaces, getHeat, type Place } from './places';
import { IMAGE_RATIO, getStaticMap } from './mapView';

const props = defineProps<{ places: Place[] }>();

const focusPlaces = computed(() => getFocusPlaces(props.places));
const map = computed(() => focusPlaces.value.length ? getStaticMap(focusPlaces.value) : null);
const heatOf = (place: Place) => getHeat(place, focusPlaces.value);
</script>

<style scoped>
.PlaceMapPreview{
    position: relative;
    height: var(--preview-height, 150px);
    overflow: hidden;
    background: #3c4a3a;
}
/* Immer mindestens so hoch wie der Kasten, auf breiten Bildschirmen oben und unten beschnitten */
.mp-image{
    position: absolute;
    top: 50%;
    left: 50%;
    width: max(100%, calc(var(--preview-height, 150px) * 2.4));
    transform: translate(-50%, -50%);
}
.mp-image img{
    display: block;
    width: 100%;
    height: 100%;
}
.mp-heat{
    position: absolute;
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255, 45, 70, .95) 0%, rgba(255, 90, 60, .75) 25%, rgba(255, 190, 70, .4) 48%, rgba(255, 220, 90, 0) 70%);
    transform: translate(-50%, -50%);
}
.mp-live{
    position: absolute;
    width: 14px;
    height: 14px;
    border: 2px solid white;
    border-radius: 50%;
    background: #E5484D;
    transform: translate(-50%, -50%);
    animation: mp-pulse 1.6s infinite;
}
@keyframes mp-pulse{
    0%{ box-shadow: 0 0 0 0 rgba(229, 72, 77, .8); }
    70%{ box-shadow: 0 0 0 16px rgba(229, 72, 77, 0); }
    100%{ box-shadow: 0 0 0 0 rgba(229, 72, 77, 0); }
}
@media (prefers-reduced-motion: reduce){
    .mp-live{ animation: none; box-shadow: 0 0 0 5px rgba(229, 72, 77, .4); }
}
</style>
