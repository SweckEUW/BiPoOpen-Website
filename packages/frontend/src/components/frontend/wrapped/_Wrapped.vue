<template>
    <!-- Vollbild ueber Kopfzeile und Navigation: Folien wie Stories (Design WP-01 bis WP-11).
         Gestaltet ist alles auf 390 x 844, die Buehne wird auf den Bildschirm skaliert. -->
    <Teleport to="body">
        <div class="Wrapped" role="dialog" aria-modal="true" :aria-label="`BiPo Wrapped ${WRAPPED_YEAR}`">
            <div
                ref="frameRef"
                class="wr-frame"
                @pointerdown="onPointerDown"
                @pointerup="onPointerUp"
                @pointercancel="pointerStart = null"
            >
                <!-- Hintergrund je Folie, Wechsel per Ueberblendung -->
                <TransitionGroup name="wr-bg">
                    <div :key="activeSlide.key" class="wr-bg" :style="{ background: activeSlide.background }"></div>
                </TransitionGroup>

                <div class="wr-stage" :class="{ 'wr-stage--light': activeSlide.light }" :style="{ transform: `translate(-50%, -50%) scale(${scale})` }">
                    <div class="wr-top">
                        <div class="wr-progress" aria-hidden="true">
                            <span
                                v-for="(slide, slideIndex) in slides"
                                :key="slide.key"
                                class="wr-progress-segment"
                                :class="{ 'wr-progress-segment--done': slideIndex <= index }"
                            ></span>
                        </div>
                        <div class="wr-head">
                            <span class="wr-brand"><img :src="WRAPPED_LOGO" alt="" class="wr-logo">BiPo Wrapped {{ WRAPPED_YEAR }}</span>
                            <button type="button" class="wr-close" aria-label="Wrapped schließen" @click="close">✕</button>
                        </div>
                    </div>

                    <!-- Tippflaechen wie im Design: links zurueck, rechts weiter (unten bleibt Platz fuer Knoepfe) -->
                    <template v-if="activeSlide.tap !== false">
                        <button type="button" class="wr-tap wr-tap--prev" :disabled="index === 0" aria-label="Zurück" @click="onTap(-1)"></button>
                        <button type="button" class="wr-tap wr-tap--next" :disabled="index === lastIndex" aria-label="Weiter" @click="onTap(1)"></button>
                    </template>

                    <Transition :name="direction > 0 ? 'wr-next' : 'wr-prev'">
                        <div :key="activeSlide.key" class="wr-slide" aria-live="polite">
                            <component :is="activeSlide.component" />
                        </div>
                    </Transition>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, provide, ref, shallowRef, watch, type Component } from 'vue';
import { useRouter } from 'vue-router';
import { getGameData, type GameData } from '@/util/gameDataCache';
import { useProfile } from '@/components/frontend/multiplayer/useProfile';
import { toProfilePlayerName } from '@/components/frontend/playerProfile/PlayerProfileUtilFunctions';
import { WRAPPED_LOGO, WRAPPED_YEAR, markWrappedSeen } from './wrapped';
import { WRAPPED_CONTEXT } from './wrappedContext';
import { getRecords, getWrappedPlayer, getYearLeague, getYearPlayerNames, getYearRanking, getYearTournament } from './wrappedStats';
import SlideIntro from './slides/SlideIntro.vue';
import SlideLoading from './slides/SlideLoading.vue';
import SlideNumbers from './slides/SlideNumbers.vue';
import SlideTournament from './slides/SlideTournament.vue';
import SlideLeague from './slides/SlideLeague.vue';
import SlideRanking from './slides/SlideRanking.vue';
import SlideRecords from './slides/SlideRecords.vue';
import SlideName from './slides/SlideName.vue';
import SlideYou from './slides/SlideYou.vue';
import SlideFriends from './slides/SlideFriends.vue';
import SlideType from './slides/SlideType.vue';
import SlideShare from './slides/SlideShare.vue';

type SlideDef = { key: string; component: Component; background: string; light?: boolean; tap?: boolean };

const router = useRouter();
const { profileName } = useProfile();

// ─── Daten ───
const data = shallowRef<GameData | null>(null);
const failed = ref(false);
getGameData().then(loaded => data.value = loaded).catch(() => failed.value = true);

// Spieler: gewaehlt auf Folie 7, mit eigenem Profil auf diesem Handy wird die Folie uebersprungen
const personName = ref<string | null>(null);
const profileMatch = computed(() => {
    if (!data.value || !profileName.value) return null;
    const wanted = toProfilePlayerName(profileName.value).toLowerCase();
    return getYearPlayerNames(data.value, WRAPPED_YEAR).find(entry => entry.name.toLowerCase() === wanted)?.name ?? null;
});
watch(profileMatch, name => { if (name && !personName.value) personName.value = name; }, { immediate: true });

const player = computed(() => data.value && personName.value ? getWrappedPlayer(data.value, WRAPPED_YEAR, personName.value) : null);

// ─── Folien ───
const BG = {
    intro: 'linear-gradient(165deg, #F25C6B 0%, #C93848 45%, #0C1E47 100%)',
    numbers: 'linear-gradient(180deg, #0C1E47 0%, #1A2F63 100%)',
    tournament: 'linear-gradient(180deg, #2E2A5C 0%, #0C1E47 100%)',
    league: 'linear-gradient(180deg, #14405A 0%, #0C1E47 100%)',
    ranking: 'linear-gradient(180deg, #3D2152 0%, #0C1E47 100%)',
    records: 'linear-gradient(180deg, #23366E 0%, #0C1E47 100%)',
    name: '#F6F7F9',
    you: 'linear-gradient(180deg, #13265A 0%, #0C1E47 100%)',
    friends: 'linear-gradient(180deg, #0C1E47 0%, #1A2F63 100%)',
    type: 'radial-gradient(120% 80% at 50% 30%, #1E5A44 0%, #0C1E47 72%)',
    share: '#101318',
};

const slides = computed<SlideDef[]>(() => {
    const list: SlideDef[] = [{ key: 'intro', component: SlideIntro, background: BG.intro, tap: false }];
    const loaded = data.value;
    if (!loaded) return [...list, { key: 'loading', component: SlideLoading, background: BG.numbers }];

    list.push({ key: 'numbers', component: SlideNumbers, background: BG.numbers });
    if (getYearTournament(loaded, WRAPPED_YEAR)) list.push({ key: 'tournament', component: SlideTournament, background: BG.tournament });
    if (getYearLeague(loaded, WRAPPED_YEAR)) list.push({ key: 'league', component: SlideLeague, background: BG.league });
    if (getYearRanking(loaded, WRAPPED_YEAR)) list.push({ key: 'ranking', component: SlideRanking, background: BG.ranking });
    if (getRecords(loaded).length) list.push({ key: 'records', component: SlideRecords, background: BG.records });
    if (!profileMatch.value) list.push({ key: 'name', component: SlideName, background: BG.name, light: true, tap: false });

    if (player.value) {
        list.push({ key: 'you', component: SlideYou, background: BG.you });
        list.push({ key: 'friends', component: SlideFriends, background: BG.friends });
        // Unter 10 Spielen gibt es keinen Spielertyp, die Folie faellt weg
        if (player.value.type) list.push({ key: 'type', component: SlideType, background: BG.type });
        list.push({ key: 'share', component: SlideShare, background: BG.share, tap: false });
    }
    return list;
});

const index = ref(0);
const direction = ref(1);
const lastIndex = computed(() => slides.value.length - 1);
const activeSlide = computed(() => slides.value[Math.min(index.value, lastIndex.value)]);

// Weiter erst nach der Namenswahl
const canLeave = (slide: SlideDef) => slide.key !== 'name' || !!player.value;

const go = (step: number) => {
    if (step > 0 && !canLeave(activeSlide.value)) return;
    const target = Math.min(lastIndex.value, Math.max(0, index.value + step));
    if (target === index.value) return;
    direction.value = step;
    index.value = target;
};

const setPerson = (name: string) => personName.value = name;
const restart = () => {
    direction.value = -1;
    index.value = 0;
};

// Aus der App gekommen: zurueck dorthin, sonst (Push, Link) auf die Startseite
const close = () => {
    if (window.history.state?.back) router.back();
    else router.push('/');
};

provide(WRAPPED_CONTEXT, { year: WRAPPED_YEAR, data, failed, personName, player, setPerson, next: () => go(1), restart });

// ─── Skalierung: 390 x 844 passend in den Rahmen ───
const STAGE_WIDTH = 390;
const STAGE_HEIGHT = 844;
const frameRef = ref<HTMLElement | null>(null);
const scale = ref(1);
let resizeObserver: ResizeObserver | null = null;
const updateScale = () => {
    const frame = frameRef.value;
    if (!frame) return;
    const style = getComputedStyle(frame);
    const width = frame.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const height = frame.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    scale.value = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT);
};

// ─── Wischen: links/rechts blaettert, nach unten schliesst. Danach kein Tipp auf die Tippflaeche. ───
const SWIPE_DISTANCE = 50;
const pointerStart = ref<{ x: number; y: number } | null>(null);
let swiped = false;

const onPointerDown = (event: PointerEvent) => {
    pointerStart.value = { x: event.clientX, y: event.clientY };
    swiped = false;
};

const onPointerUp = (event: PointerEvent) => {
    if (!pointerStart.value) return;
    const dx = event.clientX - pointerStart.value.x;
    const dy = event.clientY - pointerStart.value.y;
    pointerStart.value = null;

    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
        swiped = true;
        go(dx < 0 ? 1 : -1);
    } else if (dy > SWIPE_DISTANCE * 2 && dy > Math.abs(dx)) {
        swiped = true;
        close();
    }
};

const onTap = (step: number) => {
    if (swiped) {
        swiped = false;
        return;
    }
    go(step);
};

const onKeydown = (event: KeyboardEvent) => {
    // Tippen im Namensfeld blaettert nicht
    if ((event.target as HTMLElement | null)?.closest('input, textarea')) return;
    if (event.key === 'ArrowRight') go(1);
    else if (event.key === 'ArrowLeft') go(-1);
    else if (event.key === 'Escape') close();
};

// Seite darunter scrollt nicht mit
let previousOverflow = '';
onMounted(() => {
    markWrappedSeen();
    previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeydown);
    updateScale();
    resizeObserver = new ResizeObserver(updateScale);
    if (frameRef.value) resizeObserver.observe(frameRef.value);
});
onBeforeUnmount(() => {
    document.documentElement.style.overflow = previousOverflow;
    window.removeEventListener('keydown', onKeydown);
    resizeObserver?.disconnect();
});
</script>

<style scoped>
.Wrapped{
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #070F24;
}

/* Handy: ganzer Bildschirm. Groessere Bildschirme: Story-Format in der Mitte */
.wr-frame{
    position: relative;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    overflow: hidden;
    padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
}
@media (min-width: 600px){
    .wr-frame{
        width: min(440px, calc((100dvh - 48px) * 390 / 844));
        height: min(952px, calc(100dvh - 48px));
        border-radius: 24px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, .5);
    }
}

.wr-bg{
    position: absolute;
    inset: 0;
}
.wr-bg-enter-active, .wr-bg-leave-active{
    transition: opacity .45s ease;
}
.wr-bg-enter-from, .wr-bg-leave-to{
    opacity: 0;
}

.wr-stage{
    position: absolute;
    top: calc(50% + (env(safe-area-inset-top) - env(safe-area-inset-bottom)) / 2);
    left: 50%;
    width: 390px;
    height: 844px;
    color: #FFFFFF;
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    transform-origin: center;
}

.wr-top{
    position: absolute;
    top: 12px;
    right: 12px;
    left: 12px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.wr-progress{
    display: flex;
    gap: 4px;
}
.wr-progress-segment{
    flex: 1;
    height: 3px;
    border-radius: 2px;
    background: rgba(255, 255, 255, .28);
    transition: background-color .3s ease;
}
.wr-progress-segment--done{
    background: rgba(255, 255, 255, .95);
}
.wr-head{
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 24px;
}
.wr-brand{
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    font-weight: 800;
}
/* BiPo-Open-Logo (quadratisches Bild mit Rand oben und unten) */
.wr-logo{
    width: 32px;
    height: 32px;
    margin: -6px -2px -6px -4px;
    object-fit: contain;
}
.wr-close{
    display: flex;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    margin-right: -12px;
    padding: 0;
    border: none;
    background: transparent;
    color: inherit;
    font-size: 20px;
    opacity: .85;
    cursor: pointer;
}

/* Helle Folie (Name eingeben): dunkle Kopfzeile */
.wr-stage--light{
    color: #1F2328;

    .wr-progress-segment{ background: rgba(31, 35, 40, .28); }
    .wr-progress-segment--done{ background: rgba(31, 35, 40, .95); }
}

.wr-tap{
    position: absolute;
    top: 70px;
    bottom: 120px;
    z-index: 3;
    padding: 0;
    border: none;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.wr-tap:disabled{
    cursor: default;
}
.wr-tap--prev{
    left: 0;
    width: 30%;
}
.wr-tap--next{
    right: 0;
    width: 70%;
}

.wr-slide{
    position: absolute;
    inset: 0;
    z-index: 2;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    padding: 78px 22px 34px;
}

/* Folienwechsel: neue Folie kommt aus der Blaetterrichtung */
.wr-next-enter-active, .wr-next-leave-active,
.wr-prev-enter-active, .wr-prev-leave-active{
    transition: opacity .3s ease, transform .3s ease;
}
.wr-next-enter-from, .wr-prev-leave-to{
    opacity: 0;
    transform: translateX(24px);
}
.wr-next-leave-to, .wr-prev-enter-from{
    opacity: 0;
    transform: translateX(-24px);
}

@media (prefers-reduced-motion: reduce){
    .wr-next-enter-from, .wr-next-leave-to, .wr-prev-enter-from, .wr-prev-leave-to{
        transform: none;
    }
}
</style>

<style>
/* Bausteine aller Folien (wie im Design: .big, .kick, .tile, .btn und die Einblend-Animationen a1-a5).
   :where() = ohne Gewicht, die Stile der einzelnen Folien gehen immer vor */
:where(.Wrapped){
    .wr-big{ font-weight: 900; letter-spacing: -.5px; line-height: .95; }
    .wr-kick{ font-size: 12px; font-weight: 800; letter-spacing: 1.4px; }
    .wr-tile{ display: flex; flex-direction: column; gap: 2px; padding: 14px; border-radius: 18px; }
    .wr-btn{
        box-sizing: border-box;
        margin: 0;
        padding: 0 18px;
        border: none;
        background: transparent;
        color: inherit;
        font-family: inherit;
        text-decoration: none;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: 52px;
        border-radius: 26px;
        font-size: 16px;
        font-weight: 800;
        cursor: pointer;
    }
    .wr-btn:focus-visible{ outline: 3px solid #51C4EB; outline-offset: 2px; }
    .wr-btn:disabled{ opacity: .5; cursor: default; }
    .wr-label{ font-size: 10.5px; font-weight: 800; letter-spacing: 1.2px; opacity: .65; }
    .wr-note{ font-size: 11.5px; opacity: .55; }
    .wr-a1{ animation: wr-up .5s .1s both; }
    .wr-a2{ animation: wr-up .5s .3s both; }
    .wr-a3{ animation: wr-up .5s .5s both; }
    .wr-a4{ animation: wr-up .5s .7s both; }
    .wr-a5{ animation: wr-up .5s .9s both; }
}
@keyframes wr-up{
    from{ transform: translateY(18px); opacity: 0; }
    to{ transform: none; opacity: 1; }
}
@media (prefers-reduced-motion: reduce){
    :where(.Wrapped) :is(.wr-a1, .wr-a2, .wr-a3, .wr-a4, .wr-a5){ animation: none; }
}
</style>
