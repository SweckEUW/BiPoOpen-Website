<template>
    <!-- WP-07 · Name eingeben (helle Folie): Spielersuche wie sonst auf der Seite.
         Mit eigenem Profil auf dem Handy wird die Folie uebersprungen. -->
    <span class="wr-kick wr-a1 sn-kick">JETZT GEHT'S UM DICH</span>
    <h2 class="wr-big wr-a1 sn-title">Wer bist<br>du am Tisch?</h2>
    <p class="wr-a2 sn-text">Such dich, so wie du bei den Spielen stehst.</p>

    <!-- Ausgewaehlt: klar als Karte mit Haken -->
    <div v-if="selectedPlayer" class="sn-selected wr-a2">
        <WrappedAvatar :name="selectedPlayer.name" :size="48" />
        <span class="sn-player-text">
            <b v-fit-text class="sn-player-name">{{ selectedPlayer.name }}</b>
            <span class="sn-player-sub">{{ subline(selectedPlayer) }}</span>
        </span>
        <span class="sn-check" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <button type="button" class="sn-change" @click="change">Ändern</button>
    </div>

    <!-- Suche: Antippen oeffnet die Liste, Tippen filtert -->
    <div v-else class="sn-search wr-a2">
        <label class="sn-field" :class="{ 'sn-field--open': open }">
            <span class="sr-only">Spieler suchen</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9AA0A8" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            <input
                ref="inputRef"
                v-model="query"
                type="text"
                autocomplete="off"
                enterkeyhint="search"
                placeholder="Spieler suchen"
                role="combobox"
                :aria-expanded="open"
                aria-controls="sn-results"
                @focus="open = true"
                @blur="open = false"
                @keydown.enter.prevent="results[0] && pick(results[0].name)"
            >
        </label>
        <ul v-if="open" id="sn-results" class="sn-results" role="listbox">
            <li v-for="player in results" :key="player.name" role="option" :aria-selected="false">
                <button type="button" class="sn-result" @pointerdown.prevent @click="pick(player.name)">
                    <WrappedAvatar :name="player.name" :size="36" />
                    <span class="sn-player-text">
                        <span class="sn-result-name">{{ player.name }}<span v-if="player.name === profilePlayer" class="sn-me">Dein Profil</span></span>
                        <span class="sn-player-sub">{{ subline(player) }}</span>
                    </span>
                </button>
            </li>
            <li v-if="!results.length" class="sn-empty">Kein Spieler mit Spielen {{ year }} gefunden.</li>
        </ul>
    </div>

    <div style="flex: 1"></div>
    <button type="button" class="wr-btn wr-a4 sn-start" :disabled="!selectedPlayer" @click="start">Mein Wrapped starten</button>
    <span class="sn-hint">Hast du auf diesem Handy dein Profil gewählt, wird dieser Schritt übersprungen.</span>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import { useWrapped } from '../wrappedContext';
import { getYearPlayerNames } from '../wrappedStats';
import { rankPlayerNames } from '@/components/shared/playerNameSearch';
import { getLeagueTeamForPlayer } from '@/components/frontend/league/LeaguePlayersData';
import { useProfile } from '@/components/frontend/multiplayer/useProfile';
import { toProfilePlayerName } from '@/components/frontend/playerProfile/PlayerProfileUtilFunctions';
import WrappedAvatar from '../WrappedAvatar.vue';

type YearPlayer = { name: string; games: number };

const { year, data, personName, setPerson, next } = useWrapped();
const { profileName } = useProfile();

// Nur wer im Jahr gespielt hat
const players = computed(() => getYearPlayerNames(data.value!, year));
const gamesByName = computed(() => Object.fromEntries(players.value.map(player => [player.name, player.games])));
const profilePlayer = computed(() => {
    if (!profileName.value) return null;
    const wanted = toProfilePlayerName(profileName.value).toLowerCase();
    return players.value.find(player => player.name.toLowerCase() === wanted)?.name ?? null;
});

const query = ref('');
const open = ref(false);
const selected = ref<string | null>(personName.value);
const inputRef = ref<HTMLInputElement | null>(null);

// Ohne Eingabe: eigenes Profil zuerst, dann die meisten Spiele. Mit Eingabe: wie die Spielersuche der Seite.
const results = computed<YearPlayer[]>(() => {
    const names = query.value.trim()
        ? rankPlayerNames(players.value.map(player => player.name), query.value, gamesByName.value)
        : [...(profilePlayer.value ? [profilePlayer.value] : []), ...players.value.map(player => player.name).filter(name => name !== profilePlayer.value)];
    return names.slice(0, 5).map(name => ({ name, games: gamesByName.value[name] ?? 0 }));
});

const selectedPlayer = computed(() => selected.value ? { name: selected.value, games: gamesByName.value[selected.value] ?? 0 } : null);

const subline = (player: YearPlayer) => {
    const team = getLeagueTeamForPlayer(player.name);
    return `${player.games} ${player.games === 1 ? 'Spiel' : 'Spiele'} ${year}${team ? ` · ${team}` : ''}`;
};

const pick = (name: string) => {
    selected.value = name;
    query.value = '';
    open.value = false;
};

const change = async () => {
    selected.value = null;
    await nextTick();
    inputRef.value?.focus();
};

const start = () => {
    if (!selected.value) return;
    setPerson(selected.value);
    next();
};
</script>

<style scoped>
.sn-kick{
    margin-top: 18px;
    color: #C93848;
}
.sn-title{
    margin: 10px 0 8px;
    color: #1F2328;
    font-size: 40px;
}
.sn-text{
    margin: 0 0 20px;
    color: #5F6670;
    font-size: 15px;
}
.sn-search{
    position: relative;
    z-index: 6;
}
.sn-field{
    display: flex;
    align-items: center;
    gap: 10px;
    height: 56px;
    padding: 0 16px;
    border: 2px solid #DCDFE4;
    border-radius: 16px;
    background: #FFFFFF;
    transition: border-color .15s ease;

    input{
        flex: 1;
        min-width: 0;
        border: none;
        outline: none;
        background: transparent;
        color: #1F2328;
        font: inherit;
        font-size: 18px;
        font-weight: 700;
        user-select: text;
        -webkit-user-select: text;
    }
    input::placeholder{
        color: #9AA0A8;
        font-weight: 500;
    }
}
.sn-field--open, .sn-field:focus-within{
    border-color: #EA5160;
}
.sr-only{
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
}
.sn-results{
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    left: 0;
    margin: 0;
    padding: 6px;
    overflow: hidden;
    border-radius: 16px;
    background: #FFFFFF;
    box-shadow: 0 12px 32px rgba(16, 24, 40, .16);
    list-style: none;
}
.sn-result{
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 8px 10px;
    border: none;
    border-radius: 12px;
    background: transparent;
    color: #1F2328;
    font: inherit;
    text-align: left;
    cursor: pointer;
}
.sn-result:hover, .sn-result:focus-visible{
    outline: none;
    background: #F4F5F7;
}
.sn-result-name{
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 700;
}
.sn-me{
    padding: 1px 7px;
    border-radius: 999px;
    background: #FDE6E8;
    color: #B42236;
    font-size: 10.5px;
    font-weight: 800;
}
.sn-player-text{
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
}
.sn-player-sub{
    color: #5F6670;
    font-size: 12.5px;
}
.sn-empty{
    padding: 12px 10px;
    color: #5F6670;
    font-size: 14px;
}
.sn-selected{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 12px 12px 14px;
    border: 2px solid #EA5160;
    border-radius: 16px;
    background: #FFF6F7;
    color: #1F2328;
}
.sn-player-name{
    font-size: 18px;
    white-space: nowrap;
}
.sn-check{
    display: flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 13px;
    background: #EA5160;
    color: #FFFFFF;
}
.sn-change{
    flex-shrink: 0;
    min-height: 44px;
    padding: 0 6px;
    border: none;
    background: transparent;
    color: #B42236;
    font: inherit;
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
}
.sn-start{
    background: #EA5160;
    color: #FFFFFF;
}
.sn-hint{
    margin-top: 10px;
    color: #6B717B;
    font-size: 12px;
    text-align: center;
}
</style>
