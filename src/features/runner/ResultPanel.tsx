"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { useToast } from "@/components/ui/ToastProvider";
import type { Exam } from "@/core/schema";
import { reviewTargets } from "@/core/score";
import { t } from "@/i18n";
import { storeFor, useRunner } from "./store";
import { formatDuration } from "@/core/time";
import { TopicReport } from "./TopicReport";
import { useResult } from "./useResult";

/** Resultado da prova corrigida. A nota final só aparece sem discursivas pendentes. */
export function ResultPanel({ exam }: { exam: Exam }) {
  const result = useResult(exam);
  const ref = useRef<HTMLDivElement>(null);
  const answers = useRunner(exam.id, (s) => s.attempt.answers);
  const grades = useRunner(exam.id, (s) => s.attempt.grades);
  const seconds = useRunner(exam.id, (s) => (s.attempt.timer ? s.attempt.elapsedSec : undefined));
  const targets = useMemo(() => reviewTargets(exam, answers, grades), [exam, answers, grades]);
  const confirm = useConfirm();
  const toast = useToast();

  async function redo() {
    const ok = await confirm({
      title: t("modal.reviewTitle"),
      body: t("modal.reviewBody", { n: targets.length }),
      confirmLabel: t("modal.reviewConfirm"),
    });
    if (!ok) return;
    storeFor(exam.id).getState().startReview(targets);
    window.scrollTo({ top: 0, behavior: "smooth" });
    toast("success", t("toast.reviewStarted"));
  }

  // Ao aparecer, leva o resultado para o centro da tela (uma vez).
  useEffect(() => {
    const id = setTimeout(
      () => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }),
      80,
    );
    return () => clearTimeout(id);
  }, []);

  return (
    <div
      ref={ref}
      data-testid="result"
      className="my-6 rounded-xl border-2 border-ink bg-accent-soft p-4 sm:p-5 print:hidden"
      aria-live="polite"
    >
      <div className="text-2xl font-extrabold tracking-tight sm:text-3xl">
        {t("runner.resultObjective", {
          hits: result.objective.hits,
          total: result.objective.total,
          percent: result.objectivePercent,
        })}
      </div>
      {seconds ? (
        <p className="mt-1 text-sm text-muted" data-testid="result-time">
          {t("runner.resultTime", { time: formatDuration(seconds) })}
        </p>
      ) : null}
      {result.objective.unanswered > 0 && (
        <p className="mt-2">{t("runner.unansweredNote", { n: result.objective.unanswered })}</p>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
        <div className="rounded-xl border border-line bg-paper px-3.5 py-3">
          <span className="badge badge-ai">{t("runner.autoBadge")}</span>
          <p>
            {t("runner.objectivePoints", {
              earned: result.objective.earned,
              max: result.objective.max,
            })}
          </p>
        </div>
        {result.open.total > 0 && (
          <div className="rounded-xl border border-line bg-paper px-3.5 py-3">
            <span className="badge badge-warm">{t("runner.assistedBadge")}</span>
            <p>
              {t("runner.openPoints", { earned: result.open.earned, max: result.open.max })}{" "}
              {result.open.pending > 0
                ? t("runner.openPending", { n: result.open.pending })
                : t("runner.openDone")}
            </p>
          </div>
        )}
        <div className="rounded-xl border border-line bg-paper px-3.5 py-3">
          {result.final ? (
            <>
              <span className="badge badge-ok">{t("runner.finalBadge")}</span>
              <p>
                <strong>
                  {t("runner.finalValue", {
                    earned: result.earned,
                    max: result.max,
                    percent: result.percent,
                  })}
                </strong>
              </p>
            </>
          ) : (
            <>
              <span className="badge badge-muted">{t("runner.partialBadge")}</span>
              <p>{t("runner.partialNote", { n: result.open.pending })}</p>
            </>
          )}
        </div>
      </div>
      <TopicReport exam={exam} />
      <div className="mt-4 border-t border-accent-line pt-3">
        {targets.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button type="button" className="btn btn-primary" onClick={redo} data-testid="redo-wrong">
              <RotateCcw size={18} aria-hidden="true" />
              {t("runner.reviewAgain", { n: targets.length })}
            </button>
            <span className="min-w-[12rem] flex-1 text-sm text-muted" data-testid="redo-hint">{t("runner.reviewAgainHint")}</span>
          </div>
        ) : (
          <p className="text-sm font-bold">
            {result.final ? t("runner.reviewAllRight") : t("runner.reviewWaiting")}
          </p>
        )}
      </div>
    </div>
  );
}
