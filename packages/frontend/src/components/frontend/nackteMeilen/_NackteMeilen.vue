<template>
    <div class="NackteMeilen">
        <PageHeader title="Nackte Meilen">
            <template #title-extra><InfoButton term="nackteMeilenSeite" /></template>
        </PageHeader>
        <div class="nm-content">

            <!-- Zaehler: offen und erledigt -->
            <div>
                <div class="nm-stats">
                    <div class="nm-stat">
                        <div class="nm-stat-value">{{ isLoading ? '–' : offen.length }}</div>
                        <div class="nm-stat-label">noch offen</div>
                    </div>
                    <div class="nm-stat nm-stat-done">
                        <div class="nm-stat-value">{{ isLoading ? '–' : absolviert.length }}</div>
                        <div class="nm-stat-label">schon gelaufen</div>
                    </div>
                </div>

                <div class="nm-hint">
                    Wer ein Spiel mit 0 Treffern beendet, schuldet eine nackte Meile.
                    <router-link to="/Regeln" class="nm-hero-link">Regeln <i class="pi pi-angle-right"></i></router-link>
                    · <router-link to="/Offene-Shots" class="nm-hero-link">Offene Shots 🥃 <i class="pi pi-angle-right"></i></router-link>
                </div>
            </div>

            <section v-if="isLoading" class="nm-section" aria-busy="true">
                <div class="nm-section-head">
                    <h2 class="nm-section-title">Wer noch läuft</h2>
                    <span class="nm-section-meta">nach Anzahl</span>
                </div>
                <SkeletonList :rows="6" class="nm-card"/>
            </section>

            <template v-else>
                <!-- Offene Meilen je Spieler -->
                <section class="nm-section">
                    <div class="nm-section-head">
                        <h2 class="nm-section-title">Wer noch läuft</h2>
                        <span class="nm-section-meta">nach Anzahl</span>
                    </div>

                    <div class="nm-card">
                        <div v-if="!debtors.length" class="nm-empty">Alle Meilen sind gelaufen.</div>

                        <div v-for="debtor in visibleDebtors" :key="debtor.name" class="nm-entry">
                            <button type="button" class="nm-row" :aria-expanded="expandedName === debtor.name" @click="toggleDebtor(debtor.name)">
                                <Avatar :name="debtor.name" class="nm-avatar"/>
                                <div class="nm-main">
                                    <div class="nm-name" v-fit-text>{{ debtor.name }}</div>
                                    <div class="nm-dashes">
                                        <span v-for="index in Math.min(debtor.miles.length, MAX_DASHES)" :key="index" class="nm-dash"></span>
                                    </div>
                                </div>
                                <span class="nm-count">{{ debtor.miles.length }}</span>
                                <i class="pi nm-chevron" :class="expandedName === debtor.name ? 'pi-chevron-up' : 'pi-chevron-down'"></i>
                            </button>

                            <div v-if="expandedName === debtor.name" class="nm-games">
                                <MatchElement v-for="mile in debtor.miles" :key="mile.match._id" :match="mile.match" :gameType="getGameType(mile.match)" showChip timestamp="date" compact/>
                            </div>
                        </div>

                        <button v-if="hiddenDebtorCount" type="button" class="nm-more" @click="showAllDebtors = true">
                            + {{ hiddenDebtorCount }} Spieler mit je 1 Meile
                        </button>
                    </div>
                </section>

                <!-- Absolvierte Meilen, neueste zuerst -->
                <section v-if="absolviert.length" class="nm-section">
                    <div class="nm-section-head">
                        <h2 class="nm-section-title">Zuletzt gelaufen</h2>
                        <button v-if="absolviert.length > RECENT_RUN_COUNT" type="button" class="nm-section-link" @click="showAllRuns = !showAllRuns">
                            {{ showAllRuns ? 'Weniger' : `Alle ${absolviert.length}` }}
                            <i class="pi" :class="showAllRuns ? 'pi-angle-up' : 'pi-angle-right'"></i>
                        </button>
                    </div>

                    <div class="nm-card">
                        <div v-for="(run, index) in visibleRuns" :key="index" class="nm-entry">
                            <div class="nm-row nm-row-static">
                                <Avatar :name="formatPlayerName(run.name)" class="nm-avatar nm-avatar-done"/>
                                <div class="nm-main">
                                    <div class="nm-name" v-fit-text>{{ formatPlayerName(run.name) }}</div>
                                </div>
                                <span class="nm-done-date">{{ formatDate(run.completedAt) }} ✓</span>
                            </div>
                            <!-- Von Hand eingetragene Meilen haben kein Spiel -->
                            <div v-if="run.match" class="nm-games">
                                <MatchElement :match="run.match" :gameType="getGameType(run.match)" showChip timestamp="date" compact/>
                            </div>
                        </div>
                    </div>
                </section>
            </template>

        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import Avatar from '@/components/shared/Avatar.vue';
import InfoButton from '@/components/shared/InfoButton.vue';
import MatchElement from '@/components/shared/MatchElement/MatchElement.vue';
import PageHeader from '@/components/shared/PageHeader.vue';
import SkeletonList from '@/components/shared/SkeletonList.vue';
import { useGrayPage } from '@/components/shared/useGrayPage';
import { onGameSaved } from '@/components/shared/GameEntry/useAddGame';
import { getAllOpenGames } from '@/components/frontend/openGames/OpenGamesUtilFunctions';
import { getAllLeagueGames } from '@/components/frontend/league/LeagueUtilFunctions';
import { formatPlayerName } from '@/components/frontend/home/homeUtil';
import { getNackteMeilen, type OffeneMeile } from './nackteMeilen';

// Ein Strich pro offener Meile, ab hier nur noch die Zahl
const MAX_DASHES = 10;
const RECENT_RUN_COUNT = 3;

useGrayPage();

// shallowRef: Spiele werden nur komplett ersetzt. Offene Spiele und Liga (inkl. Cup) zaehlen.
const games = shallowRef<Match[]>([]);
const isLoading = ref(true);
// Liga-Altdaten haben keine Felder, an denen MatchElement die Spielart erkennt
const leagueGameIds = shallowRef(new Set<string>());
const getGameType = (match: Match) => leagueGameIds.value.has(match._id) && !match.cupId ? 'league' : undefined;

const loadGames = async () => {
    const [openGames, leagueGames] = await Promise.all([getAllOpenGames(), getAllLeagueGames().catch(() => [] as Match[])]);
    leagueGameIds.value = new Set(leagueGames.map(match => match._id));
    games.value = [...openGames, ...leagueGames];
    isLoading.value = false;
};
loadGames();
onGameSaved(loadGames);

const nackteMeilen = computed(() => getNackteMeilen(games.value));
const offen = computed(() => nackteMeilen.value.offen);
const absolviert = computed(() => nackteMeilen.value.absolviert);

// ─── Wer noch laeuft ───
// Offene Meilen je Spieler: meiste zuerst, bei Gleichstand die juengste Meile zuerst.
const debtors = computed(() => {
    const milesByName = new Map<string, OffeneMeile[]>();
    offen.value.forEach((mile) => {
        const name = formatPlayerName(mile.name);
        milesByName.set(name, [...(milesByName.get(name) ?? []), mile]);
    });

    return [...milesByName.entries()]
        .map(([name, miles]) => ({ name, miles: miles.sort((a, b) => b.time - a.time) }))
        .sort((a, b) => b.miles.length - a.miles.length || b.miles[0].time - a.miles[0].time);
});

// Spieler mit nur einer Meile erst auf Klick, ausser es gibt nur solche.
const showAllDebtors = ref(false);
const multiMileDebtors = computed(() => debtors.value.filter(debtor => debtor.miles.length > 1));
const visibleDebtors = computed(() => showAllDebtors.value || !multiMileDebtors.value.length ? debtors.value : multiMileDebtors.value);
const hiddenDebtorCount = computed(() => debtors.value.length - visibleDebtors.value.length);

const expandedName = ref<string | null>(null);
const toggleDebtor = (name: string) => {
    expandedName.value = expandedName.value === name ? null : name;
};

// ─── Zuletzt gelaufen ───
const showAllRuns = ref(false);
const visibleRuns = computed(() => showAllRuns.value ? absolviert.value : absolviert.value.slice(0, RECENT_RUN_COUNT));

// ─── Formatierung ───
// 26.09.26
const formatDate = (date: Date) => date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' });
</script>

<style scoped>
.NackteMeilen{
    max-width: 720px;
    margin: 0 auto;
    padding: 8px 0 32px;
}
.nm-content{
    display: flex;
    flex-direction: column;
    gap: 24px;
}

/* ─── Zaehler ─── */
.nm-stats{
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
}
.nm-stat{
    padding: 12px 12px 10px;
    border-radius: 14px;
    background: var(--bp-surface);
    box-shadow: 0 1px 2px rgba(16, 24, 40, .06);
}
.nm-stat-value{
    font-size: 28px;
    font-weight: 800;
    line-height: 1.1;
    color: var(--bp-text-strong);
}
.nm-stat-done .nm-stat-value{
    color: #2EA3C7;
}
.nm-stat-label{
    font-size: 13px;
    color: var(--bp-text-muted);
}
.nm-hint{
    margin-top: 12px;
    font-size: 13px;
    color: var(--bp-text-muted);
}
.nm-hero-link{
    color: var(--bp-text-strong);
    font-weight: 700;
    text-decoration: none;
}
.nm-hero-link .pi{
    font-size: 11px;
}

/* ─── Abschnitte ─── */
.nm-section-head{
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 10px;
}
.nm-section-title{
    margin: 0;
    font-size: 17px;
    font-weight: 800;
    color: var(--bp-text-strong);
}
.nm-section-meta{
    font-size: 12px;
    color: var(--bp-text-subtle);
}
.nm-section-link{
    padding: 0;
    border: none;
    background: none;
    color: var(--main-color);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
}
.nm-section-link .pi{
    font-size: 11px;
}

.nm-card{
    overflow: hidden;
    border: 1px solid var(--bp-border);
    border-radius: 14px;
    background: var(--bp-surface);
}
.nm-empty{
    padding: 16px;
    color: var(--bp-text-muted);
    font-size: 14px;
    text-align: center;
}

/* ─── Zeilen ─── */
.nm-entry + .nm-entry{
    border-top: 1px solid var(--bp-border);
}
.nm-row{
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    padding: 12px 14px;
    border: none;
    background: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
}
.nm-row-static{
    cursor: default;
}
.nm-avatar{
    flex-shrink: 0;
    width: 36px;
    height: 36px;
    font-size: 12px;
    font-weight: 700;
    opacity: 1;
    --avatar-background: var(--bp-fill);
    --avatar-color: var(--bp-text-muted);
}
.nm-avatar-done{
    --avatar-background: var(--secondary-color-weak);
    --avatar-color: var(--bp-secondary-text);
}
.nm-main{
    flex: 1;
    min-width: 0;
}
.nm-name{
    overflow: hidden;
    font-size: 15px;
    font-weight: 700;
    color: var(--bp-text-strong);
    white-space: nowrap;
}
.nm-dashes{
    display: flex;
    gap: 3px;
    margin-top: 5px;
}
.nm-dash{
    width: 14px;
    height: 4px;
    border-radius: 2px;
    background: var(--bp-hero);
}
.nm-count{
    font-size: 17px;
    font-weight: 800;
    color: var(--bp-text-strong);
}
.nm-chevron{
    font-size: 11px;
    color: var(--bp-text-subtle);
}
.nm-done-date{
    flex-shrink: 0;
    font-size: 13px;
    font-weight: 700;
    color: #1F97B0;
}

/* Spiele mit 0 Treffern: volle Breite fuer das MatchElement (bringt seinen Abstand unten selbst mit) */
.nm-games{
    padding: 0 12px 4px;
}

.nm-more{
    width: 100%;
    padding: 12px 14px;
    border: none;
    border-top: 1px solid var(--bp-border);
    background: none;
    color: var(--bp-text-muted);
    font-size: 13px;
    text-align: left;
    cursor: pointer;
}
</style>
