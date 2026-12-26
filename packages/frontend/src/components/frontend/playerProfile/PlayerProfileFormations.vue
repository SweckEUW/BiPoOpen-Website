<template>
    <!-- Stellungen im Erfolge-Drawer: dieselben Bilder wie die Animation im BiPo Knecht -->
    <p class="pp-forms-hint">Zählt, wenn dein Treffer im BiPo Knecht genau diese Becher stehen lässt. Im Doppel zählt auch der Treffer deines Partners.</p>
    <div class="pp-forms">
        <div v-for="{ formation, count } in sorted" :key="formation.name" class="pp-form" :class="{ 'is-locked': !count }">
            <div class="pp-form-image" :style="getFormationTileStyle(formation)">
                <KnechtFormationImage :formation="formation" still class="pp-form-rack"/>
                <span v-if="count" class="pp-form-check" aria-hidden="true"><i class="pi pi-check"></i></span>
            </div>
            <div class="pp-form-name">{{ formation.name }}</div>
            <div class="pp-form-count">
                <template v-if="count">{{ count }} × geschafft</template>
                <template v-else><i class="pi pi-lock" aria-hidden="true"></i> noch nie</template>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import KnechtFormationImage from '@/components/frontend/biPoKnecht/KnechtFormationImage.vue';
import { getFormationTileStyle } from '@/components/frontend/biPoKnecht/knechtFormations';
import type { PlayerFormation } from './playerFormations';

const props = defineProps<{ formations: PlayerFormation[] }>();

// Geworfene zuerst, sonst die Reihenfolge des Knechts
const sorted = computed(() => [...props.formations].sort((a, b) => Number(b.count > 0) - Number(a.count > 0)));
</script>

<style scoped>
.pp-forms-hint {
    margin: 0 0 10px;
    font-size: 13px;
    color: var(--bp-text-muted);
}
.pp-forms {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 10px;
}
.pp-form {
    min-width: 0;
    padding: 8px 8px 10px;
    border: 1px solid var(--bp-border);
    border-radius: 16px;
    background: var(--bp-surface);
}
.pp-form.is-locked {
    border-style: dashed;
    border-color: var(--bp-border-strong);
    background: transparent;
}
.pp-form-image {
    position: relative;
    display: grid;
    place-items: center;
    height: 124px;
    overflow: hidden;
    border-radius: 10px;
}
.is-locked .pp-form-image {
    filter: grayscale(1);
    opacity: .4;
}
.pp-form-rack {
    zoom: .56;
}
.pp-form-check {
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: var(--bp-success);
    color: white;

    .pi {
        font-size: 11px;
        font-weight: 700;
    }
}
.pp-form-name {
    margin-top: 8px;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;
    color: var(--bp-text-strong);
}
.pp-form-count {
    margin-top: 1px;
    font-size: 12px;
    font-weight: 600;
    color: var(--bp-primary-text);

    .pi {
        font-size: 10px;
    }
}
.is-locked :is(.pp-form-name, .pp-form-count) {
    font-weight: 600;
    color: var(--bp-text-muted);
}
</style>
