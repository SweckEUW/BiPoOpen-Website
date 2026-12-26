<template>
    <!-- Livestream zu einem Live-Spiel: ein Tipp, dann laeuft das Bild an Ort und Stelle -->
    <div v-if="isVisible" class="LiveStreamPlayer">
        <button v-if="state === 'idle'" type="button" class="ls-start" @click="start(game.id)">
            <span class="ls-play" aria-hidden="true"><i class="pi pi-play"></i></span>
            <span>Livestream ansehen</span>
            <DevBadge feature="stream" />
        </button>

        <div v-else ref="boxRef" class="ls-box">
            <video ref="videoRef" autoplay playsinline :muted="muted"></video>

            <div v-if="state !== 'playing'" class="ls-message" aria-live="polite">
                <template v-if="state === 'connecting'">
                    <i class="pi pi-spin pi-spinner"></i>
                    <span>Verbinde mit der Kamera …</span>
                </template>
                <template v-else>
                    <span>{{ MESSAGES[state] }}</span>
                    <button v-if="state !== 'ended'" type="button" class="ls-retry" @click="start(game.id)">Nochmal versuchen</button>
                </template>
            </div>

            <span v-if="state === 'playing'" class="ls-badge"><span class="ls-dot"></span> LIVE</span>
            <button type="button" class="ls-icon ls-close" aria-label="Livestream schließen" @click="stop"><i class="pi pi-times"></i></button>
            <div v-if="state === 'playing'" class="ls-controls">
                <button v-if="game.stream?.audio" type="button" class="ls-icon ls-sound" :aria-label="muted ? 'Ton einschalten' : 'Ton ausschalten'" @click="muted = !muted">
                    <i class="pi" :class="muted ? 'pi-volume-off' : 'pi-volume-up'"></i><span v-if="muted">Ton an</span>
                </button>
                <button type="button" class="ls-icon" aria-label="Vollbild" @click="toggleFullscreen"><i class="pi pi-window-maximize"></i></button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import DevBadge from '@/components/shared/DevBadge.vue';
import { isFeatureOn } from '@/util/featureFlags';
import type { LiveGame } from '../biPoKnecht/knechtLive';
import { useStreamViewer } from './useStreamViewer';

const props = defineProps<{ game: LiveGame }>();

const MESSAGES = {
    failed: 'Das Video ist gerade nicht verfügbar. In manchen Netzen klappt es nur im WLAN.',
    full: 'Es schauen schon zu viele zu. Versuch es gleich nochmal.',
    ended: 'Der Livestream ist beendet.',
};

const { state, stream, start, close } = useStreamViewer();
// Laufendes Bild bleibt, auch wenn das Spiel gerade ohne Stream gemeldet wird
const isVisible = computed(() => isFeatureOn('stream') && (!!props.game.stream || state.value !== 'idle'));

const videoRef = ref<HTMLVideoElement | null>(null);
const boxRef = ref<HTMLElement | null>(null);
// Browser spielen von selbst nur ohne Ton ab
const muted = ref(true);
watch([stream, videoRef], () => {
    if (!videoRef.value) return;
    videoRef.value.srcObject = stream.value;
    if (stream.value) videoRef.value.play().catch(() => {});
});

const stop = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    muted.value = true;
    close('idle');
};

// Kamera hat den Stream beendet oder neu gestartet
watch(() => props.game.stream?.id, (id, before) => {
    if (!before || state.value === 'idle') return;
    if (id) start(props.game.id);
    else close('ended');
});

// iPhones koennen nur das Video selbst im Vollbild zeigen
const toggleFullscreen = () => {
    if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
    const video = videoRef.value as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (boxRef.value?.requestFullscreen) boxRef.value.requestFullscreen().catch(() => {});
    else video?.webkitEnterFullscreen?.();
};
</script>

<style scoped>
.LiveStreamPlayer{ min-width: 0; }
.ls-start{
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 48px;
    padding: 6px 12px 6px 8px;
    border: none;
    border-radius: 10px;
    background: var(--bp-primary-weak);
    color: var(--bp-text-strong);
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
}
.ls-play{
    display: flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: var(--main-color);
    color: white;
}
.ls-play .pi{
    margin-left: 2px;
    font-size: 14px;
}
.ls-box{
    position: relative;
    aspect-ratio: 16 / 9;
    border-radius: 10px;
    background: black;
    overflow: hidden;
}
.ls-box:fullscreen{ border-radius: 0; }
.ls-box video{
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
}
.ls-message{
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    padding: 16px 48px;
    background: rgba(0, 0, 0, .7);
    color: white;
    font-size: 14px;
    text-align: center;
}
.ls-retry{
    min-height: 44px;
    padding: 0 16px;
    border: 1px solid rgba(255, 255, 255, .5);
    border-radius: 12px;
    background: none;
    color: white;
    font: inherit;
    font-weight: 700;
    cursor: pointer;
}
.ls-badge{
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 999px;
    background: #C9343A;
    color: white;
    font-size: 12px;
    font-weight: 800;
}
.ls-dot{
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: white;
}
.ls-icon{
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-width: 44px;
    height: 44px;
    border: none;
    border-radius: 999px;
    background: rgba(0, 0, 0, .55);
    color: white;
    font: inherit;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}
.ls-close{
    position: absolute;
    top: 6px;
    right: 6px;
}
.ls-controls{
    position: absolute;
    right: 6px;
    bottom: 6px;
    display: flex;
    gap: 6px;
}
.ls-sound:has(span){ padding: 0 14px; }
</style>
