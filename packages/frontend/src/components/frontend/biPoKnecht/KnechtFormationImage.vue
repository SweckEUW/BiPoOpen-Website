<template>
    <!-- Kleines Becher-Dreieck mit Nummern aus Sicht des Werfers (Spitze unten), dazu der Effekt der Formation.
         Im Knecht animiert, als Bild (still) im Spielerprofil. Feste Groesse, verkleinern per zoom. -->
    <div class="kc-formation" :class="[`kc-formation--${formation.effect}`, { 'kc-formation--still': still }]" :style="rootStyle">
        <div v-if="formation.effect === 'wall'" class="kc-wall"></div>
        <div v-if="formation.effect === 'donut'" class="kc-donut"></div>
        <div v-if="formation.effect === 'eye'" class="kc-sharingan"><span v-for="i in 3" :key="i" class="kc-tomoe" :style="{ '--i': i }"></span></div>
        <svg v-if="formation.effect === 'diamond' && diamondPoints" class="kc-diamond" :viewBox="`0 0 ${RACK_WIDTH} ${RACK_HEIGHT}`">
            <polygon :points="diamondPoints" />
        </svg>
        <svg v-if="formation.effect === 'stripe' && stripeLine" class="kc-stripe-line" :viewBox="`0 0 ${RACK_WIDTH} ${RACK_HEIGHT}`">
            <line :x1="stripeLine.x1" :y1="stripeLine.y1" :x2="stripeLine.x2" :y2="stripeLine.y2" />
        </svg>
        <span
            v-for="cup in formationCups"
            :key="cup.number"
            class="kc-fcup"
            :class="{ 'kc-fcup--on': cup.standing, 'kc-fcup--tower': cup.standing && formation.effect === 'towers', 'kc-fcup--hole': !cup.standing && formation.effect === 'hole' }"
            :style="cup.style"
        >{{ cup.number }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { FORMATION_COLORS, type KnechtFormation } from './knechtFormations';

const props = defineProps<{ formation: KnechtFormation; still?: boolean }>();

const ROWS = [[7, 8, 9, 10], [4, 5, 6], [2, 3], [1]];
const CUP_SIZE = 40;
const CUP_STEP = 48;
const RACK_WIDTH = CUP_STEP * 3 + CUP_SIZE;
const RACK_HEIGHT = CUP_STEP * .87 * 3 + CUP_SIZE;
const cupCenter = (number: number) => {
    const row = ROWS.findIndex(entry => entry.includes(number));
    const position = ROWS[row].indexOf(number);
    return {
        x: RACK_WIDTH / 2 + (position - (ROWS[row].length - 1) / 2) * CUP_STEP,
        y: CUP_SIZE / 2 + row * CUP_STEP * .87,
    };
};
const formationCups = computed(() => {
    const standing = new Set(props.formation.cups);
    let order = 0;
    return ROWS.flat().map(number => {
        const { x, y } = cupCenter(number);
        const isStanding = standing.has(number);
        return {
            number,
            standing: isStanding,
            style: { left: `${x - CUP_SIZE / 2}px`, top: `${y - CUP_SIZE / 2}px`, '--d': `${isStanding ? .15 + (order++) * .07 : 0}s` },
        };
    });
});
// Windmuehle: dreht sich um Becher 5. Stehen 1 und 2, im Uhrzeigersinn, sonst (1 und 3) andersherum.
const spinStyle = computed(() => {
    if (props.formation.effect !== 'spin') return undefined;
    const hub = cupCenter(5);
    const clockwise = props.formation.cups.includes(1) && props.formation.cups.includes(2);
    return { transformOrigin: `${hub.x}px ${hub.y}px`, '--kc-spin': clockwise ? '360deg' : '-360deg' };
});

// Schneise: Linie durch die fehlenden Becher
const stripeLine = computed(() => {
    const missing = ROWS.flat().filter(number => !props.formation.cups.includes(number)).map(cupCenter);
    if (missing.length < 2) return null;
    const first = missing[0], last = missing[missing.length - 1];
    const dx = last.x - first.x, dy = last.y - first.y;
    return { x1: first.x - dx * .35, y1: first.y - dy * .35, x2: last.x + dx * .35, y2: last.y + dy * .35 };
});

// Merkel-Route: Raute um die stehenden Becher, etwas groesser als die Becher selbst
const diamondPoints = computed(() => {
    const cups = props.formation.cups.map(cupCenter);
    if (cups.length < 3) return null;
    const cx = cups.reduce((sum, cup) => sum + cup.x, 0) / cups.length;
    const cy = cups.reduce((sum, cup) => sum + cup.y, 0) / cups.length;
    return cups
        .sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx))
        .map(cup => `${(cx + (cup.x - cx) * 1.55).toFixed(1)},${(cy + (cup.y - cy) * 1.55).toFixed(1)}`)
        .join(' ');
});

const rootStyle = computed(() => {
    const [color, dark] = FORMATION_COLORS[props.formation.effect];
    return { '--kc-color': color, '--kc-dark': dark, ...spinStyle.value };
});
</script>

<style scoped>
.kc-formation{
    position: relative;
    width: 184px;
    height: 165px;
}
.kc-fcup{
    position: absolute;
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border: 2.5px dashed rgba(255, 255, 255, .7);
    border-radius: 50%;
    color: rgba(255, 255, 255, .8);
    font-size: 14px;
    font-weight: 800;
    text-shadow: 0 1px 2px rgba(0, 0, 0, .4);
}
.kc-fcup--on{
    border: 4px solid white;
    background: var(--kc-color);
    color: white;
    box-shadow: 0 5px 0 var(--kc-dark), 0 10px 20px rgba(0, 0, 0, .3);
    animation: kc-fcup-pop .45s cubic-bezier(.3, 1.7, .5, 1) both;
    animation-delay: var(--d);
}
@keyframes kc-fcup-pop{
    0%{ transform: scale(0) translateY(-30px); opacity: 0; }
    100%{ transform: scale(1) translateY(0); opacity: 1; }
}
/* Berliner Mauer: Ziegelmauer waechst hinter der hinteren Reihe hoch und bröckelt */
.kc-wall{
    position: absolute;
    left: -10px;
    right: -10px;
    top: -26px;
    height: 70px;
    border-radius: 4px;
    background:
        linear-gradient(90deg, transparent 47%, rgba(0, 0, 0, .35) 47%, rgba(0, 0, 0, .35) 53%, transparent 53%) 0 0 / 34px 17px,
        linear-gradient(90deg, transparent 47%, rgba(0, 0, 0, .35) 47%, rgba(0, 0, 0, .35) 53%, transparent 53%) 17px 17px / 34px 17px,
        repeating-linear-gradient(0deg, #A0522D 0 14px, rgba(0, 0, 0, .35) 14px 17px);
    box-shadow: 0 8px 20px rgba(0, 0, 0, .35);
    transform-origin: bottom;
    animation: kc-wall 1.9s ease-out both;
}
@keyframes kc-wall{
    0%{ transform: scaleY(0); }
    30%{ transform: scaleY(1); }
    70%{ transform: scaleY(1) rotate(0); opacity: 1; }
    78%{ transform: scaleY(1) rotate(-2deg); }
    86%{ transform: scaleY(1) rotate(2deg); }
    100%{ transform: scaleY(.2) translateY(40px); opacity: 0; }
}
/* Donut: glasierter Donut mit Streuseln um die Becher */
.kc-donut{
    position: absolute;
    left: 50%;
    top: 46%;
    width: 210px;
    height: 210px;
    margin: -105px 0 0 -105px;
    border-radius: 50%;
    background:
        repeating-conic-gradient(from 7deg, transparent 0 11deg, #FFF3B0 11deg 13deg, transparent 13deg 23deg, #2EA3C7 23deg 25deg, transparent 25deg 37deg, #FFFFFF 37deg 39deg, transparent 39deg 47deg),
        radial-gradient(circle, transparent 0 55%, #F27BAA 56% 69%, #D9935A 70% 74%, #B8743E 75%);
    -webkit-mask: radial-gradient(circle, transparent 54%, black 55%, black 72%, transparent 73%);
    mask: radial-gradient(circle, transparent 54%, black 55%, black 72%, transparent 73%);
    filter: drop-shadow(0 4px 10px rgba(122, 40, 72, .45));
    animation: kc-pop-in .5s ease-out both, kc-donut 3s linear infinite;
}
@keyframes kc-donut{
    100%{ rotate: 360deg; }
}
@keyframes kc-pop-in{
    0%{ transform: scale(.3); opacity: 0; }
    100%{ transform: scale(1); opacity: 1; }
}
/* Sharingan: rotes Auge, drei Tomoe kreisen, stehende Becher schwarz */
.kc-sharingan{
    position: absolute;
    left: 50%;
    top: 46%;
    width: 200px;
    height: 200px;
    margin: -100px 0 0 -100px;
    border: 6px solid #111;
    border-radius: 50%;
    background: radial-gradient(circle, #111 0 12%, #E5191F 13% 62%, #111 63% 65%, #E5191F 66%);
    box-shadow: 0 0 24px rgba(229, 25, 31, .7);
    animation: kc-pop-in .5s ease-out both, kc-sharingan 1.6s cubic-bezier(.6, 0, .4, 1) .4s infinite;
}
.kc-tomoe{
    position: absolute;
    left: 50%;
    top: 50%;
    width: 22px;
    height: 22px;
    margin: -11px 0 0 -11px;
    border-radius: 50% 50% 50% 0;
    background: #111;
    transform: rotate(calc(var(--i) * 120deg)) translateY(-62px) rotate(45deg);
}
@keyframes kc-sharingan{
    100%{ rotate: 360deg; }
}
.kc-formation--eye .kc-fcup--on{
    background: #111;
    box-shadow: 0 5px 0 #000, 0 0 16px rgba(229, 25, 31, .8);
}

/* Windmuehle: dreht sich nach dem Aufploppen */
.kc-formation--spin{
    animation: kc-shuriken 1.1s cubic-bezier(.5, 0, .3, 1) .9s both;
}
@keyframes kc-shuriken{
    100%{ rotate: var(--kc-spin, 360deg); }
}

/* Arschlochbecher: das Loch in der Mitte pulsiert, die Becher drumherum wackeln */
.kc-fcup--hole{
    border: none;
    background: radial-gradient(circle, #1F1F1F 0%, #1F1F1F 45%, transparent 72%);
    color: transparent;
    animation: kc-hole .6s ease-in-out .5s 3 alternate both;
}
@keyframes kc-hole{
    0%{ transform: scale(.8); }
    100%{ transform: scale(1.3); }
}
.kc-formation--hole .kc-fcup--on{
    animation: kc-fcup-pop .45s cubic-bezier(.3, 1.7, .5, 1) both, kc-wobble .25s ease-in-out 4 alternate;
    animation-delay: var(--d), 1s;
}
@keyframes kc-wobble{
    0%{ rotate: -8deg; }
    100%{ rotate: 8deg; }
}
/* Twin Towers: zwei Becher wachsen zu Tuermen */
.kc-fcup--tower{
    border-radius: 4px 4px 50% 50% / 4px 4px 20px 20px;
    background:
        repeating-linear-gradient(90deg, transparent 0 6px, rgba(255, 255, 255, .55) 6px 9px),
        repeating-linear-gradient(0deg, var(--kc-color) 0 7px, var(--kc-dark) 7px 9px);
    animation: kc-fcup-pop .45s cubic-bezier(.3, 1.7, .5, 1) both, kc-tower .9s cubic-bezier(.3, 1.3, .5, 1) both;
    animation-delay: var(--d), .7s;
}
@keyframes kc-tower{
    0%{ height: 40px; translate: 0 0; }
    100%{ height: 120px; translate: 0 -80px; }
}
/* Schneise: Strahl fegt durch die Luecke */
/* Merkel-Route: Raute zeichnet sich um die Becher und pulsiert */
.kc-diamond{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
}
.kc-diamond polygon{
    fill: rgba(255, 255, 255, .12);
    stroke: white;
    stroke-width: 8;
    stroke-linejoin: round;
    stroke-dasharray: 520;
    stroke-dashoffset: 520;
    filter: drop-shadow(0 0 10px var(--kc-color));
    transform-origin: center;
    transform-box: fill-box;
    animation: kc-stripe-draw .8s ease-out .5s forwards, kc-diamond-pulse 1.1s ease-in-out 1.3s infinite;
}
@keyframes kc-diamond-pulse{
    50%{ transform: scale(1.06); }
}
.kc-stripe-line{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
}
.kc-stripe-line line{
    stroke: white;
    stroke-width: 14;
    stroke-linecap: round;
    stroke-dasharray: 400;
    stroke-dashoffset: 400;
    filter: drop-shadow(0 0 8px var(--kc-color));
    animation: kc-stripe-draw .7s ease-out .6s forwards;
}
@keyframes kc-stripe-draw{
    100%{ stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce){
    .kc-formation:not(.kc-formation--still) :is(.kc-wall, .kc-donut, .kc-sharingan, .kc-diamond){ display: none; }
    .kc-formation--spin{ animation: none; }
    .kc-fcup{ animation: none !important; }
}

/* Standbild: alles so, wie es nach dem Aufploppen steht */
.kc-formation--still,
.kc-formation--still *{
    animation: none !important;
}
.kc-formation--still .kc-fcup--tower{
    height: 120px;
    translate: 0 -80px;
}
.kc-formation--still :is(.kc-diamond polygon, .kc-stripe-line line){
    stroke-dashoffset: 0;
}
</style>
