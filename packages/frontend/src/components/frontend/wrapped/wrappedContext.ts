import { inject, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { GameData } from '@/util/gameDataCache';
import type { WrappedPlayer } from './wrappedStats';

// Von _Wrapped.vue an alle Folien: Daten, gewaehlter Spieler, Blaettern
export type WrappedContext = {
    year: number;
    data: Ref<GameData | null>;
    failed: Ref<boolean>;
    personName: Ref<string | null>;
    player: ComputedRef<WrappedPlayer | null>;
    setPerson: (name: string) => void;
    next: () => void;
    restart: () => void;
};

export const WRAPPED_CONTEXT: InjectionKey<WrappedContext> = Symbol('wrapped');

export const useWrapped = () => inject(WRAPPED_CONTEXT)!;
