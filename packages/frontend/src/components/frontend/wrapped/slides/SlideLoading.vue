<template>
    <!-- Bis alle Spiele geladen sind -->
    <div class="SlideLoading">
        <template v-if="failed">
            <span class="wr-kick" style="color: #FF8A96">KEINE VERBINDUNG</span>
            <p class="sl-text">Die Spiele konnten nicht geladen werden. Bitte später nochmal öffnen.</p>
        </template>
        <template v-else>
            <span class="sl-spinner" aria-hidden="true"></span>
            <p class="sl-text">Dein Jahr wird zusammengezählt.</p>
        </template>
    </div>
</template>

<script setup lang="ts">
import { useWrapped } from '../wrappedContext';

const { failed } = useWrapped();
</script>

<style scoped>
.SlideLoading{
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    text-align: center;
}
.sl-text{
    margin: 0;
    font-size: 16px;
    opacity: .85;
}
.sl-spinner{
    width: 34px;
    height: 34px;
    border: 3px solid rgba(255, 255, 255, .25);
    border-top-color: #FFFFFF;
    border-radius: 50%;
    animation: sl-spin .9s linear infinite;
}
@keyframes sl-spin{
    to{ transform: rotate(360deg); }
}
</style>
