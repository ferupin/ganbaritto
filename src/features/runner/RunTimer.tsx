"use client";

import { Pause, Play, Timer } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatClock } from "@/core/time";
import { t } from "@/i18n";
import { storeFor, useRunner } from "./store";

/** A cada quantos segundos o tempo vai para a tentativa salva (o tique em si não grava nada). */
const COMMIT_EVERY = 10;

/**
 * Cronômetro opcional: só mede o tempo (sem limite e sem alarme). Conta enquanto a aba está
 * visível e a prova não foi finalizada; o botão pausa. O tique mexe só no relógio do store,
 * então a prova não é redesenhada a cada segundo.
 */
export function RunTimer({ examId }: { examId: string }) {
  const timer = useRunner(examId, (s) => s.attempt.timer === true);
  const finished = useRunner(examId, (s) => s.attempt.finished);
  const hydrated = useRunner(examId, (s) => s.hydrated);
  const attemptId = useRunner(examId, (s) => s.attempt.attemptId);
  const clock = useRunner(examId, (s) => s.clock);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  useEffect(() => {
    if (!hydrated || !timer || finished) return;
    const store = storeFor(examId);
    const commit = () => {
      const s = store.getState();
      if (s.attempt.elapsedSec !== Math.floor(s.clock)) s.setElapsed(s.clock);
    };
    const id = setInterval(() => {
      if (pausedRef.current || document.visibilityState !== "visible") return;
      store.setState((s) => ({ clock: s.clock + 1 }));
      if (store.getState().clock % COMMIT_EVERY === 0) commit();
    }, 1000);
    const onHide = () => commit();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      // Ao pausar/desmontar, o que foi contado vai para a tentativa. Na finalização,
      // `finish` já levou o relógio junto.
      if (!storeFor(examId).getState().attempt.finished) commit();
    };
  }, [examId, hydrated, timer, finished, attemptId]);

  // trocar de tentativa (refazer prova) volta ao relógio sem pausa
  useEffect(() => setPaused(false), [attemptId]);

  if (!timer || finished) return null;
  return (
    <span className="inline-flex items-center gap-1.5" data-testid="run-timer">
      <Timer size={15} aria-hidden="true" />
      <span className="sr-only">{t("runner.timerLabel")}: </span>
      <span className="tabular-nums" data-testid="run-timer-value">
        {formatClock(clock)}
      </span>
      {paused && <span className="text-[13px]">({t("runner.timerPaused")})</span>}
      <button
        type="button"
        className="inline-flex size-7 items-center justify-center rounded-full border border-line-strong hover:bg-accent-soft"
        aria-pressed={paused}
        aria-label={paused ? t("runner.timerResume") : t("runner.timerPause")}
        title={paused ? t("runner.timerResume") : t("runner.timerPause")}
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
      </button>
    </span>
  );
}
