"use client";

import { useEffect, useMemo, useState } from "react";
import type { Exam } from "@/core/schema";
import {
  WEAK_BELOW,
  mergeTopicScores,
  startHere,
  toScores,
  topicPercent,
  topicStats,
  type TopicScore,
} from "@/core/topics";
import { t } from "@/i18n";
import { loadHistory } from "@/storage/attempts";
import { useRunner } from "./store";

/** Quantas provas inteiras anteriores entram na comparação "últimas provas". */
const PREVIOUS = 4;

/**
 * Relatório por assunto da tentativa corrigida, com "Comece por aqui" nos mais fracos e,
 * quando há provas anteriores, o desempenho somado delas. Só aparece com 2 assuntos ou mais.
 */
export function TopicReport({ exam }: { exam: Exam }) {
  const answers = useRunner(exam.id, (s) => s.attempt.answers);
  const grades = useRunner(exam.id, (s) => s.attempt.grades);
  const attemptId = useRunner(exam.id, (s) => s.attempt.attemptId);
  const stats = useMemo(() => topicStats(exam, answers, grades), [exam, answers, grades]);
  const [before, setBefore] = useState<{ n: number; scores: TopicScore[] }>({ n: 0, scores: [] });

  useEffect(() => {
    // provas inteiras anteriores (a revisão tem só as questões erradas e puxaria a média para baixo)
    const prev = loadHistory(exam.id)
      .filter((h) => h.attemptId !== attemptId && !h.review && h.topics && h.topics.length > 0)
      .slice(-PREVIOUS);
    setBefore({ n: prev.length, scores: mergeTopicScores(prev.map((h) => h.topics ?? [])) });
  }, [exam.id, attemptId]);

  const recent = useMemo(() => {
    if (before.n === 0) return null;
    const merged = mergeTopicScores([before.scores, toScores(stats)]);
    return { n: before.n + 1, byTopic: new Map(merged.map((m) => [m.topic, m])) };
  }, [before, stats]);

  if (stats.length < 2) return null;
  const weak = startHere(stats);

  return (
    <section className="mt-4 border-t border-accent-line pt-3" data-testid="topic-report" aria-labelledby="topic-title">
      <h3 id="topic-title" className="text-base font-extrabold">
        {t("runner.topicsTitle")}
      </h3>
      <p className="text-sm text-muted">{t("runner.topicsLead")}</p>
      <ul className="mt-2 grid gap-2">
        {stats.map((s) => {
          const p = topicPercent(s);
          const r = recent?.byTopic.get(s.topic);
          const rp = r ? topicPercent(r) : null;
          const isWeak = weak.includes(s.topic);
          return (
            <li key={s.topic} className="rounded-xl border border-line bg-paper px-3 py-2" data-testid="topic-row">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="min-w-0 flex-1 break-words font-bold">{s.topic}</span>
                {isWeak && <span className="badge badge-warm">{t("runner.topicsStart")}</span>}
              </div>
              <p className="text-sm text-muted">
                {p === null
                  ? t("runner.topicsWaiting")
                  : t("runner.topicsRow", { percent: p, earned: s.earned, max: s.max })}
                {s.pending > 0 && p !== null && <> · {t("runner.topicsWaiting")}</>}
                {recent && rp !== null && <> · {t("runner.topicsRecent", { n: recent.n, percent: rp })}</>}
              </p>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full border border-line bg-paper-2"
                role="img"
                aria-label={t("runner.topicsBarLabel", { topic: s.topic })}
              >
                <div
                  className={p !== null && p < WEAK_BELOW ? "h-full bg-warm-line" : "h-full bg-ok-line"}
                  style={{ width: `${p ?? 0}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {weak.length === 0 && stats.every((s) => topicPercent(s) !== null) && (
        <p className="mt-2 text-sm font-bold">{t("runner.topicsAllGood", { limit: WEAK_BELOW })}</p>
      )}
    </section>
  );
}
