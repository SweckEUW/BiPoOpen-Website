<template>
    <!-- WP-09 · Freund & Feind -->
    <span class="wr-kick wr-a1 sf-kick">FREUND &amp; FEIND</span>
    <h2 class="wr-big wr-a1 sf-title">Mit wem du<br>gewinnst und<br>gegen wen nicht.</h2>
    <div class="sf-list">
        <div v-if="player.partner" class="wr-a2">
            <div class="wr-tile sf-tile">
                <span class="wr-kick sf-label" style="color: #6EE7A0">DEIN LIEBLINGSPARTNER</span>
                <span class="sf-row">
                    <span class="sf-avatars"><WrappedAvatar :name="player.partner.name" :size="44" ring="#0C1E47" /></span>
                    <span class="sf-who"><b v-fit-text>{{ player.partner.name }}</b><span>{{ player.partner.games }} Spiele zusammen</span></span>
                    <b class="wr-big sf-value" style="color: #6EE7A0">{{ player.partner.wins }} S</b>
                </span>
            </div>
        </div>
        <div v-if="player.favoriteOpponent" class="wr-a3">
            <div class="wr-tile sf-tile">
                <span class="wr-kick sf-label" style="color: #51C4EB">DEIN LIEBLINGSGEGNER</span>
                <span class="sf-row">
                    <span class="sf-avatars"><WrappedAvatar v-for="(name, nameIndex) in player.favoriteOpponent.names" :key="name" :name="name" :size="44" ring="#0C1E47" :style="{ marginLeft: nameIndex ? '-12px' : '0' }" /></span>
                    <span class="sf-who"><b v-fit-text>{{ player.favoriteOpponent.label }}</b><span>{{ favoriteText }}</span></span>
                    <b class="wr-big sf-value" style="color: #51C4EB">{{ player.favoriteOpponent.wins }}:{{ player.favoriteOpponent.losses }}</b>
                </span>
            </div>
        </div>
        <div v-if="player.nemesis" class="wr-a4">
            <div class="wr-tile sf-tile">
                <span class="wr-kick sf-label" style="color: #FF8F99">DEIN ANGSTGEGNER</span>
                <span class="sf-row">
                    <span class="sf-avatars"><WrappedAvatar v-for="(name, nameIndex) in player.nemesis.names" :key="name" :name="name" :size="44" ring="#0C1E47" :style="{ marginLeft: nameIndex ? '-12px' : '0' }" /></span>
                    <span class="sf-who"><b v-fit-text>{{ player.nemesis.label }}</b><span>Revanche {{ year + 1 }}?</span></span>
                    <b class="wr-big sf-value" style="color: #FF8F99">{{ player.nemesis.wins }}:{{ player.nemesis.losses }}</b>
                </span>
            </div>
        </div>
        <p v-if="!player.partner && !player.favoriteOpponent && !player.nemesis" class="sf-empty wr-a2">
            Noch zu wenige Spiele mit denselben Leuten. Mindestens 3 Spiele gegen dieselben Gegner, dann steht hier mehr.
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWrapped } from '../wrappedContext';
import WrappedAvatar from '../WrappedAvatar.vue';

const { year, player: playerRef } = useWrapped();
const player = computed(() => playerRef.value!);

const favoriteText = computed(() => {
    const { wins, losses } = player.value.favoriteOpponent!;
    return wins / (wins + losses) >= 0.75 ? 'du gewinnst fast immer' : `${wins} Siege in ${wins + losses} Spielen`;
});
</script>

<style scoped>
.sf-kick{
    margin-top: 18px;
    color: #51C4EB;
}
.sf-title{
    margin: 10px 0 22px;
    font-size: 40px;
}
.sf-list{
    display: flex;
    flex-direction: column;
    gap: 10px;
}
.sf-tile{
    gap: 10px;
    padding: 16px;
    background: rgba(255, 255, 255, .08);
}
.sf-label{
    font-size: 11px;
}
.sf-row{
    display: flex;
    align-items: center;
    gap: 12px;
}
.sf-avatars{
    display: flex;
}
.sf-who{
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;

    b{ font-size: 19px; white-space: nowrap; }
    span{ font-size: 13px; opacity: .8; }
}
.sf-value{
    font-size: 30px;
    white-space: nowrap;
}
.sf-empty{
    margin: 0;
    font-size: 15px;
    line-height: 1.4;
    opacity: .85;
}
</style>
