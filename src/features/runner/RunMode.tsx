"use client";

import { BookOpenCheck, ClipboardList, RotateCcw } from "lucide-react";
import { Segmented } from "@/components/ui/Segmented";
import { t } from "@/i18n";
import { storeFor, useRunner } from "./store";

/**
 * Escolha do modo antes de começar: prova normal ou modo estudo. Depois da primeira resposta
 * o modo trava (senão dava para "ver a resposta" e voltar atrás). Em tentativa de revisão,
 * mostra só o aviso de revisão.
 */
export function RunMode({ examId, reviewCount }: { examId: string; reviewCount: number | null }) {
  const mode = useRunner(examId, (s) => s.attempt.mode ?? "normal");
  const shuffled = useRunner(examId, (s) => s.attempt.shuffleSeed !== undefined);
  const timed = useRunner(examId, (s) => s.attempt.timer === true);
  const started = useRunner(examId, (s) => Object.keys(s.attempt.answers).length > 0 || s.attempt.finished);

  if (reviewCount !== null)
    return (
      <p className="callout print:hidden" data-testid="review-banner">
        <RotateCcw size={16} aria-hidden="true" className="mr-1.5 inline text-accent-text" />
        {t("runner.reviewBanner", { n: reviewCount })}
      </p>
    );

  if (started)
    return (
      <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-muted print:hidden">
        <span className={`badge ${mode === "study" ? "badge-ai" : "badge-muted"}`} data-testid="mode-badge">
          {mode === "study" ? t("runner.modeStudy") : t("runner.modeNormal")}
        </span>
        {shuffled && <span className="badge badge-muted" data-testid="shuffle-badge">{t("runner.badgeShuffle")}</span>}
        {timed && <span className="badge badge-muted" data-testid="timer-badge">{t("runner.badgeTimer")}</span>}
        <span>{t("runner.modeLocked")}</span>
      </p>
    );

  return (
    <fieldset className="mb-4 min-w-0 rounded-xl border border-line bg-paper-2 p-3.5 print:hidden" data-testid="run-mode">
      <legend className="flex items-center gap-1.5 px-1 font-bold">
        {mode === "study" ? <BookOpenCheck size={17} aria-hidden="true" /> : <ClipboardList size={17} aria-hidden="true" />}
        {t("runner.modeLabel")}
      </legend>
      <Segmented
        label={t("runner.modeLabel")}
        value={mode}
        equal
        options={[
          { value: "normal", label: t("runner.modeNormal") },
          { value: "study", label: t("runner.modeStudy") },
        ]}
        onChange={(v) => storeFor(examId).getState().setMode(v)}
      />
      <p className="mt-2 text-[13px] text-muted">
        {mode === "study" ? t("runner.modeStudyHint") : t("runner.modeNormalHint")}
      </p>
      <div className="mt-3 grid gap-2.5 border-t border-line pt-3">
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-0.5 size-[22px] flex-none accent-accent"
            checked={shuffled}
            onChange={(e) => storeFor(examId).getState().setOption("shuffle", e.target.checked)}
          />
          <span>
            <span className="font-bold">{t("runner.optShuffle")}</span>
            <span className="block text-[13px] text-muted">{t("runner.optShuffleHint")}</span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-0.5 size-[22px] flex-none accent-accent"
            checked={timed}
            onChange={(e) => storeFor(examId).getState().setOption("timer", e.target.checked)}
          />
          <span>
            <span className="font-bold">{t("runner.optTimer")}</span>
            <span className="block text-[13px] text-muted">{t("runner.optTimerHint")}</span>
          </span>
        </label>
      </div>
    </fieldset>
  );
}
