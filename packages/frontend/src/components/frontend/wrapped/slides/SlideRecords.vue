<template>
    <!-- WP-06 · Die Rekordhalter -->
    <span class="wr-kick wr-a1 sr-kick">DIE REKORDHALTER</span>
    <h2 class="wr-big wr-a1 sr-title">Für die<br>Ewigkeit.</h2>
    <p class="wr-a1 sr-sub">Die Bestmarken aller Zeiten.</p>
    <div class="sr-list wr-a2">
        <div v-for="record in mainRecords" :key="record.key" class="sr-row">
            <span class="sr-icon" aria-hidden="true">{{ record.icon }}</span>
            <span class="sr-who">
                <span class="sr-label">{{ record.label }}</span>
                <span class="sr-holder"><WrappedAvatar :name="record.holder" :size="26" /><b v-fit-text>{{ record.holder }}</b></span>
            </span>
            <span class="sr-value"><b class="wr-big">{{ formatNumber(record.value) }}</b><span>{{ record.unit }}</span></span>
        </div>
    </div>
    <div v-if="mutedRecord" class="sr-list wr-a3" style="margin-top: 8px">
        <div class="sr-row sr-row--muted">
            <span class="sr-icon" aria-hidden="true">{{ mutedRecord.icon }}</span>
            <span class="sr-who">
                <span class="sr-label">{{ mutedRecord.label }}</span>
                <span class="sr-holder"><WrappedAvatar :name="mutedRecord.holder" :size="26" /><b v-fit-text>{{ mutedRecord.holder }}</b></span>
            </span>
            <span class="sr-value"><b class="wr-big">{{ formatNumber(mutedRecord.value) }}</b><span>{{ mutedRecord.unit }}</span></span>
        </div>
    </div>
    <span class="wr-note sr-note">Rekorde wie im Spielerprofil</span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useWrapped } from '../wrappedContext';
import { formatNumber, getRecords } from '../wrappedStats';
import WrappedAvatar from '../WrappedAvatar.vue';

const { data } = useWrapped();
const records = computed(() => getRecords(data.value!));
const mainRecords = computed(() => records.value.filter(record => !record.muted));
const mutedRecord = computed(() => records.value.find(record => record.muted));
</script>

<style scoped>
.sr-kick{
    margin-top: 18px;
    color: #F3CF6B;
}
.sr-title{
    margin: 10px 0 8px;
    font-size: 40px;
}
.sr-sub{
    margin: 0 0 18px;
    font-size: 14.5px;
    opacity: .8;
}
.sr-list{
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.sr-row{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border-radius: 16px;
    background: rgba(255, 255, 255, .07);
}
.sr-row--muted{
    opacity: .75;
}
.sr-icon{
    width: 30px;
    font-size: 24px;
    text-align: center;
}
.sr-who{
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
}
.sr-label{
    color: #F3CF6B;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1px;
}
.sr-holder{
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;

    b{
        flex: 1;
        min-width: 0;
        font-size: 16px;
        white-space: nowrap;
    }
}
.sr-value{
    display: flex;
    flex-direction: column;
    align-items: flex-end;

    b{ font-size: 28px; }
    span{ font-size: 11px; opacity: .75; }
}
.sr-note{
    margin-top: auto;
}
</style>
