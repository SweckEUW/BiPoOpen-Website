<template>
    <!-- Kleines Becher-Dreieck mit Nummern aus Sicht des Werfers (Spitze unten), dazu der Effekt der Formation.
         Im Knecht animiert, als Bild (still) im Spielerprofil. Feste Groesse, verkleinern per zoom. -->
    <div class="kc-formation" :class="[`kc-formation--${formation.effect}`, { 'kc-formation--still': still, 'kc-formation--scene': hasScene }]" :style="rootStyle">
        <KnechtFormationScene v-if="hasScene" :formation="formation" :still="still" />
        <div v-if="formation.effect === 'donut'" class="kc-donut"></div>
        <div v-if="formation.effect === 'eye'" class="kc-sharingan"><span v-for="i in 3" :key="i" class="kc-tomoe" :style="{ '--i': i }"></span></div>
        <svg v-if="linePaths.length" class="kc-lines" :viewBox="`0 0 ${RACK_WIDTH} ${RACK_HEIGHT}`">
            <polyline v-for="points in linePaths" :key="points" :points="points" />
        </svg>
        <!-- Illuminati: Auge hinter Becher 5, der als Iris stehen bleibt -->
        <svg v-if="formation.effect === 'pyramid'" class="kc-eye" viewBox="-60 -50 120 100">
            <line v-for="i in 12" :key="i" class="kc-eye-ray" x1="0" y1="-37" x2="0" y2="-47" :transform="`scale(1.2 1) rotate(${i * 30})`" />
            <path class="kc-eye-ball" d="M-49 0 Q0 -58 49 0 Q0 58 -49 0 Z" />
        </svg>
        <span
            v-for="cup in formationCups"
            :key="cup.number"
            class="kc-fcup"
            :class="{ 'kc-fcup--on': cup.standing, 'kc-fcup--iris': cup.standing && cup.number === 5 && formation.effect === 'pyramid', 'kc-fcup--hole': !cup.standing && formation.effect === 'hole', 'kc-fcup--gap5': !cup.standing && cup.number === 5 }"
            :style="cup.style"
        >{{ cup.number }}</span>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { FORMATION_COLORS, type FormationEffect, type KnechtFormation } from './knechtFormations';
import KnechtFormationScene from './KnechtFormationScene.vue';

const props = defineProps<{ formation: KnechtFormation; still?: boolean }>();

// Diese Effekte sind eine gezeichnete Szene hinter den Bechern
const SCENES: FormationEffect[] = ['wall', 'checkpoint', 'towers', 'hair', 'mankini', 'letter', 'pipeline', 'van', 'triangle', 'diamond', 'stripe', 'bra'];
const hasScene = computed(() => SCENES.includes(props.formation.effect));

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

// Linien von Becher zu Becher: das A vom A-Team
const EFFECT_LINES: Partial<Record<FormationEffect, number[][]>> = {
    van: [[7, 4, 2, 1, 3, 6, 10], [4, 5, 6]],
};
const linePaths = computed(() => (EFFECT_LINES[props.formation.effect] ?? []).map(cups =>
    cups.map(cupCenter).map(({ x, y }) => `${x},${y.toFixed(1)}`).join(' ')));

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
/* Szenen ragen etwas ueber das Becher-Dreieck hinaus: im Knecht Platz bis zum Titel */
.kc-formation--scene:not(.kc-formation--still){
    margin: 30px 0 36px;
}
.kc-formation--hair .kc-fcup--on{ background: #54483E; box-shadow: 0 4px 8px rgba(0, 0, 0, .4); }
.kc-formation--mankini .kc-fcup--on{ background: #4E9A06; box-shadow: 0 4px 0 #2F6100, 0 8px 14px rgba(0, 0, 0, .3); }
.kc-formation--towers .kc-fcup--on{ background: #4A5661; box-shadow: 0 5px 0 #2A323A, 0 8px 14px rgba(0, 0, 0, .3); }
/* Fehlende Becher auf Haut und Logo: dunkler Rand, Weiss waere dort nicht zu sehen */
:is(.kc-formation--hair, .kc-formation--letter) .kc-fcup:not(.kc-fcup--on){
    border-color: rgba(60, 10, 10, .4);
    color: rgba(60, 10, 10, .5);
    text-shadow: none;
}
/* Borat: Umrisse ueber dem Brusthaar */
.kc-formation--mankini .kc-fcup:not(.kc-fcup--on){
    border-color: white;
    background: rgba(74, 48, 34, .35);
    color: white;
}
/* Bermudadreieck, Gazastreifen und BH: Umrisse auf hellem Meer, Sand und Himmel */
:is(.kc-formation--triangle, .kc-formation--stripe, .kc-formation--bra) .kc-fcup:not(.kc-fcup--on){
    border-color: rgba(6, 43, 69, .5);
    color: rgba(6, 43, 69, .65);
    text-shadow: none;
}
/* Nord Stream: der gesprengte Platz liegt auf der hellen Explosion */
.kc-formation--pipeline .kc-fcup--gap5{
    border-color: #5E1206;
    color: #5E1206;
    text-shadow: none;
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
/* Linien hinter den Bechern: das A vom A-Team */
.kc-lines{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
}
.kc-lines polyline{
    fill: none;
    stroke: white;
    stroke-width: 16;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-dasharray: 520;
    stroke-dashoffset: 520;
    animation: kc-line-draw .8s ease-out .6s forwards;
}
/* Illuminati: das Auge geht auf, Becher 5 ist die Iris: gruen mit weissem Rand wie jeder stehende Becher */
.kc-eye{
    position: absolute;
    left: 50%;
    top: 62px;
    width: 120px;
    height: 100px;
    margin: -50px 0 0 -60px;
    overflow: visible;
    filter: drop-shadow(0 0 12px rgba(245, 213, 101, .9));
    animation: kc-pop-in .4s ease-out .7s both;
}
.kc-eye-ray{
    stroke: #F5D565;
    stroke-width: 4;
    stroke-linecap: round;
}
.kc-eye-ball{
    fill: #FFF3C4;
    stroke: #F5D565;
    stroke-width: 5;
    stroke-linejoin: round;
}
.kc-fcup--iris{
    background: radial-gradient(circle, #111 0 38%, var(--kc-color) 44%);
}
/* Buttplug: wackelt */
.kc-formation--plug{
    animation: kc-wobble .25s ease-in-out 1s 6 alternate;
}
@keyframes kc-line-draw{
    100%{ stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce){
    .kc-formation:not(.kc-formation--still) :is(.kc-donut, .kc-sharingan){ display: none; }
    .kc-formation--spin, .kc-formation--plug{ animation: none; }
    .kc-fcup, .kc-eye{ animation: none !important; }
}

/* Standbild: alles so, wie es nach dem Aufploppen steht */
.kc-formation--still,
.kc-formation--still *{
    animation: none !important;
}
.kc-formation--still .kc-lines polyline{
    stroke-dashoffset: 0;
}
</style>
