import { z } from "zod";
import { QuestionSchema } from "@/core/schema";
import type { ExamEdits } from "@/core/edits";
import { P, readRaw, removeRaw, writeRaw } from "./local";

export const EDITS_PREFIX = `${P}.edits.`;
const editsKey = (examId: string) => `${EDITS_PREFIX}${examId}`;

export const QuestionEditSchema = z.object({
  current: QuestionSchema,
  previous: z.array(QuestionSchema).catch([]),
  editedAt: z.string().catch(""),
});

/** Lê e valida um mapa de alterações. Entradas inválidas (id diferente da chave, por exemplo) caem fora. */
export function parseEdits(raw: unknown): ExamEdits {
  const out: ExamEdits = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    const r = QuestionEditSchema.safeParse(v);
    if (r.success && r.data.current.id === id) out[id] = r.data;
  }
  return out;
}

export function loadEdits(examId: string): ExamEdits {
  return parseEdits(readRaw(editsKey(examId)));
}

/** Sem alterações, a chave é removida (nada fica sobrando no navegador). */
export function saveEdits(examId: string, edits: ExamEdits): boolean {
  if (Object.keys(edits).length === 0) {
    removeRaw(editsKey(examId));
    return true;
  }
  return writeRaw(editsKey(examId), edits);
}

export function removeEdits(examId: string): void {
  removeRaw(editsKey(examId));
}
