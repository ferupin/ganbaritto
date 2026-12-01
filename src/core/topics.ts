import type { Exam, Part, Question } from "./schema";
import type { Answers, Grades } from "./score";

/** Abaixo disso o assunto entra em "Comece por aqui". */
export const WEAK_BELOW = 80;

export interface TopicStat {
  topic: string;
  questions: number;
  /** Pontos já conhecidos (objetivas e discursivas já corrigidas). */
  earned: number;
  max: number;
  /** Discursivas respondidas ainda sem nota: ficam de fora das contas. */
  pending: number;
}

/**
 * Assunto da questão: o campo `topic` quando existe; senão, o título da parte.
 * Assim todo banco, inclusive os antigos, tem relatório por assunto sem inventar nada.
 */
export function topicOf(q: Question, part: Part): string {
  return q.topic?.trim() || part.title.trim();
}

/** Pontos por assunto, na ordem em que aparecem na prova. */
export function topicStats(exam: Exam, answers: Answers, grades: Grades): TopicStat[] {
  const byTopic = new Map<string, TopicStat>();
  for (const part of exam.parts) {
    for (const q of part.questions) {
      const topic = topicOf(q, part);
      let s = byTopic.get(topic);
      if (!s) {
        s = { topic, questions: 0, earned: 0, max: 0, pending: 0 };
        byTopic.set(topic, s);
      }
      s.questions++;
      if (q.type === "multiple_choice") {
        s.max += q.points;
        if (answers[q.id] === q.answer) s.earned += q.points;
        continue;
      }
      const answered = (answers[q.id] ?? "").trim().length > 0;
      if (!answered) {
        s.max += q.maxPoints; // sem resposta = 0 pela rubrica
        continue;
      }
      const pts = grades[q.id]?.points;
      if (typeof pts === "number" && Number.isFinite(pts)) {
        s.max += q.maxPoints;
        s.earned += Math.min(Math.max(pts, 0), q.maxPoints);
      } else {
        s.pending++;
      }
    }
  }
  return [...byTopic.values()];
}

/** Percentual do assunto, ou null enquanto nada nele foi corrigido. */
export function topicPercent(s: { earned: number; max: number }): number | null {
  return s.max > 0 ? Math.round((s.earned / s.max) * 100) : null;
}

/** Os assuntos mais fracos (abaixo de WEAK_BELOW), do pior para o melhor. */
export function startHere(stats: readonly TopicStat[], n = 2): string[] {
  return stats
    .map((s) => ({ s, p: topicPercent(s) }))
    .filter((x): x is { s: TopicStat; p: number } => x.p !== null && x.p < WEAK_BELOW)
    .sort((a, b) => a.p - b.p || b.s.max - b.s.earned - (a.s.max - a.s.earned))
    .slice(0, n)
    .map((x) => x.s.topic);
}

export interface TopicScore {
  topic: string;
  earned: number;
  max: number;
}

/** Junta pontos de várias tentativas por assunto (soma de pontos, não média de percentuais). */
export function mergeTopicScores(runs: readonly (readonly TopicScore[])[]): TopicScore[] {
  const m = new Map<string, TopicScore>();
  for (const run of runs) {
    for (const r of run) {
      const cur = m.get(r.topic) ?? { topic: r.topic, earned: 0, max: 0 };
      cur.earned += r.earned;
      cur.max += r.max;
      m.set(r.topic, cur);
    }
  }
  return [...m.values()];
}

/** Só o que tem pontos contados vai para o histórico. */
export function toScores(stats: readonly TopicStat[]): TopicScore[] {
  return stats.filter((s) => s.max > 0).map(({ topic, earned, max }) => ({ topic, earned, max }));
}
