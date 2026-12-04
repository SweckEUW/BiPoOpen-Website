<template>
    <!-- Profilbild oder Team-Logo, sonst graue Initialen (wie im Design) -->
    <span class="WrappedAvatar" :style="{ width: `${size}px`, height: `${size}px`, fontSize: `${Math.round(size * 0.36)}px`, borderColor: ring ?? 'transparent', borderWidth: ring ? `${ringWidth}px` : '0' }">
        <img v-if="image && !failed" :src="image" alt="" @error="failed = true">
        <template v-else>{{ initials }}</template>
    </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { fetchPlayerProfileImage, getPlayerInitials, getPlayerProfileImage } from '@/components/frontend/playerProfile/PlayerProfileImageMapping';

const props = withDefaults(defineProps<{
    name: string;
    size?: number;
    logo?: string;
    ring?: string;
    ringWidth?: number;
}>(), { size: 34, ringWidth: 2 });

const failed = ref(false);
// Bildliste laden (einmal fuer alle Avatare), danach reaktiv
fetchPlayerProfileImage(props.name);
const image = computed(() => props.logo ?? getPlayerProfileImage(props.name));
const initials = computed(() => getPlayerInitials(props.name));
watch(image, () => failed.value = false);
</script>

<style scoped>
.WrappedAvatar{
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    overflow: hidden;
    border-style: solid;
    border-radius: 50%;
    background: #DADDE2;
    color: #4B5159;
    font-weight: 800;

    img{
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        background: #FFFFFF;
    }
}
</style>
