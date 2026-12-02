import { z } from "zod";
import { P, readRaw, writeRaw } from "./local";

const attemptKey = (examId: string) => `${P}.attempt.${examId}`;
const historyKey = (examId: string) => `${P}.history.${examId}`;

export const HISTORY_LIMIT = 30;

const GradeSchema = z.object({
  points: z.number().optional(),
  comment: z.string().optional(),
});

export const AttemptSchema = z.object({
  /** Identifica a tentativa (momento em que começou). */
  attemptId: z.string(),
  answers: z.record(z.string(), z.string()).catch({}),
  grades: z.record(z.string(), GradeSchema).catch({}),
  finished: z.boolean().catch(false),
  finishedAt: z.string().optional(),
  updatedAt: z.string(),
  /** "study" mostra a resposta logo depois de cada questão. Ausente = prova normal. */
  mode: z.enum(["normal", "study"]).optional().catch(undefined),
  /** Alternativas embaralhadas: semente da ordem (a mesma ao retomar). Ausente = ordem do arquivo. */
  shuffleSeed: z.number().int().optional().catch(undefined),
  /** Cronômetro ligado nesta tentativa (só mede, sem limite). */
  timer: z.boolean().optional().catch(undefined),
  /** Segundos de prova já contados (aba visível, sem pausas). */
  elapsedSec: z.number().int().nonnegative().optional().catch(undefined),
  /** Revisão: ids das únicas questões desta tentativa. Ausente = prova inteira. */
  only: z.array(z.string()).optional().catch(undefined),
});
export type Attempt = z.output<typeof AttemptSchema>;

export function newAttempt(extra: { mode?: "normal" | "study"; only?: string[] } = {}): Attempt {
  const now = new Date().toISOString();
  return {
    attemptId: now,
    answers: {},
    grades: {},
    finished: false,
    updatedAt: now,
    ...(extra.mode === "study" ? { mode: "study" as const } : {}),
    ...(extra.only && extra.only.length > 0 ? { only: extra.only } : {}),
  };
}

/** Sempre devolve uma tentativa válida: dado salvo estragado vira tentativa nova. */
export function loadAttempt(examId: string): Attempt {
  const r = AttemptSchema.safeParse(readRaw(attemptKey(examId)));
  return r.success ? r.data : newAttempt();
}

export function saveAttempt(examId: string, attempt: Attempt): boolean {
  return writeRaw(attemptKey(examId), {
    ...attempt,
    updatedAt: new Date().toISOString(),
  });
}

export const HistoryEntrySchema = z.object({
  attemptId: z.string(),
  date: z.string(),
  hits: z.number(),
  objectiveTotal: z.number(),
  objectivePercent: z.number(),
  earned: z.number(),
  max: z.number(),
  /** % geral; só definitivo se final === true. */
  percent: z.number(),
  final: z.boolean(),
  /** Tentativa só com as questões a rever (não é comparável com a prova inteira). */
  review: z.boolean().optional().catch(undefined),
  /** Resolvida no modo estudo (viu as respostas durante a prova). */
  study: z.boolean().optional().catch(undefined),
  /** Tempo da tentativa em segundos (só com cronômetro ligado). */
  seconds: z.number().optional().catch(undefined),
  /** Pontos por assunto, para o relatório "nas últimas tentativas". */
  topics: z
    .array(z.object({ topic: z.string(), earned: z.number(), max: z.number() }))
    .optional()
    .catch(undefined),
});
export type HistoryEntry = z.output<typeof HistoryEntrySchema>;

export function loadHistory(examId: string): HistoryEntry[] {
  const raw = readRaw(historyKey(examId));
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const r = HistoryEntrySchema.safeParse(x);
    return r.success ? [r.data] : [];
  });
}

/** Insere ou atualiza (mesmo attemptId) e mantém só as últimas 30. */
export function upsertHistory(examId: string, entry: HistoryEntry): boolean {
  const h = loadHistory(examId).filter((x) => x.attemptId !== entry.attemptId);
  h.push(entry);
  h.sort((a, b) => a.date.localeCompare(b.date));
  return writeRaw(historyKey(examId), h.slice(-HISTORY_LIMIT));
}
