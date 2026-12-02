import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import { newAttempt, type Attempt } from "@/storage/attempts";

export type SaveStatus = "idle" | "saved" | "error" | "off";

export interface RunnerState {
  attempt: Attempt;
  /** Já carregou a tentativa salva do navegador? Antes disso nada é gravado. */
  hydrated: boolean;
  /** Havia respostas salvas ao abrir (mostra o aviso de retomada). */
  resumed: boolean;
  save: SaveStatus;
  /** Segundos do cronômetro (vivo, não gravado a cada tique; vai para a tentativa a cada 10 s). */
  clock: number;
  hydrate: (attempt: Attempt, resumed: boolean, storageOk: boolean) => void;
  setAnswer: (id: string, value: string) => void;
  setGrade: (id: string, g: { points?: number; comment?: string }) => void;
  /** Só vale antes de responder qualquer coisa e antes de finalizar. */
  setMode: (mode: "normal" | "study") => void;
  /** Embaralhar alternativas e cronômetro: só antes de responder e de finalizar. */
  setOption: (key: "shuffle" | "timer", on: boolean) => void;
  /** Grava na tentativa os segundos contados. */
  setElapsed: (sec: number) => void;
  /** Abre uma tentativa nova só com estas questões (a anterior fica no histórico). */
  startReview: (ids: string[]) => void;
  finish: () => void;
  reset: () => void;
  setSave: (s: SaveStatus) => void;
}

function create(): StoreApi<RunnerState> {
  return createStore<RunnerState>((set) => ({
    attempt: newAttempt(),
    hydrated: false,
    resumed: false,
    save: "idle",
    clock: 0,
    hydrate: (attempt, resumed, storageOk) =>
      set({ attempt, resumed, hydrated: true, save: storageOk ? "idle" : "off", clock: attempt.elapsedSec ?? 0 }),
    setAnswer: (id, value) =>
      set((s) => ({
        attempt: { ...s.attempt, answers: { ...s.attempt.answers, [id]: value } },
      })),
    setGrade: (id, g) =>
      set((s) => ({
        attempt: { ...s.attempt, grades: { ...s.attempt.grades, [id]: g } },
      })),
    setMode: (mode) =>
      set((s) => {
        if (s.attempt.finished || Object.keys(s.attempt.answers).length > 0) return s;
        const { mode: _old, ...rest } = s.attempt;
        void _old;
        return { attempt: mode === "study" ? { ...rest, mode } : rest };
      }),
    setOption: (key, on) =>
      set((s) => {
        if (s.attempt.finished || Object.keys(s.attempt.answers).length > 0) return s;
        const { shuffleSeed: _seed, timer: _timer, ...rest } = s.attempt;
        void _seed;
        void _timer;
        const shuffleOn = key === "shuffle" ? on : _seed !== undefined;
        const timerOn = key === "timer" ? on : _timer === true;
        return {
          attempt: {
            ...rest,
            ...(shuffleOn ? { shuffleSeed: _seed ?? Math.floor(Math.random() * 2 ** 31) } : {}),
            ...(timerOn ? { timer: true } : {}),
          },
        };
      }),
    setElapsed: (sec) => set((s) => ({ attempt: { ...s.attempt, elapsedSec: Math.max(0, Math.floor(sec)) } })),
    startReview: (ids) => set(() => ({ attempt: newAttempt({ only: ids }), resumed: false, clock: 0 })),
    finish: () =>
      set((s) => ({
        attempt: {
          ...s.attempt,
          finished: true,
          finishedAt: new Date().toISOString(),
          ...(s.attempt.timer ? { elapsedSec: Math.floor(s.clock) } : {}),
        },
      })),
    reset: () => set({ attempt: newAttempt(), resumed: false, clock: 0 }),
    setSave: (save) => set({ save }),
  }));
}

/** Um store em memória por prova: trocar de prova nunca apaga o trabalho da outra. */
const stores = new Map<string, StoreApi<RunnerState>>();
export function storeFor(examId: string): StoreApi<RunnerState> {
  let s = stores.get(examId);
  if (!s) {
    s = create();
    stores.set(examId, s);
  }
  return s;
}

/** Lê uma fatia do store da prova. O componente só redesenha se a fatia mudar. */
export function useRunner<T>(examId: string, selector: (s: RunnerState) => T): T {
  return useStore(storeFor(examId), selector);
}
