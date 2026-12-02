import { validateExam, type Exam, type Question } from "./schema";

/** Quantas versões anteriores de uma questão ficam guardadas para desfazer. */
export const MAX_PREVIOUS = 10;

/**
 * Uma questão alterada pelo usuário. O banco original nunca é mexido: a alteração é uma
 * camada por cima, guardada à parte. O `id` e o tipo da questão não mudam.
 * `previous` são as versões anteriores à atual (a mais nova por último), sem contar o
 * original, que sempre está no próprio banco.
 */
export interface QuestionEdit {
  current: Question;
  previous: Question[];
  editedAt: string;
}
/** Alterações de um banco, por id de questão. */
export type ExamEdits = Record<string, QuestionEdit>;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Banco com as questões alteradas no lugar das originais. Sem alterações, devolve o mesmo objeto. */
export function applyEdits(exam: Exam, edits: ExamEdits): Exam {
  if (Object.keys(edits).length === 0) return exam;
  let changed = false;
  const parts = exam.parts.map((p) => ({
    ...p,
    questions: p.questions.map((q) => {
      const e = edits[q.id];
      if (e && e.current.id === q.id && e.current.type === q.type) {
        changed = true;
        return e.current;
      }
      return q;
    }),
  }));
  return changed ? { ...exam, parts } : exam;
}

export function originalOf(exam: Exam, id: string): Question | undefined {
  for (const p of exam.parts) for (const q of p.questions) if (q.id === id) return q;
  return undefined;
}

export type CheckResult = { ok: true; question: Question } | { ok: false; errors: string[] };

/**
 * Confere a questão alterada com as mesmas regras de um banco importado (mesmo enunciado
 * obrigatório, gabarito que existe, barras de LaTeX...). Devolve a questão já normalizada.
 */
export function checkEdit(base: Exam, edits: ExamEdits, next: Question): CheckResult {
  const original = originalOf(base, next.id);
  if (!original) return { ok: false, errors: ["A questão não existe neste banco."] };
  if (original.type !== next.type) return { ok: false, errors: ["O tipo da questão não pode mudar."] };
  const draft = applyEdits(base, edits);
  const raw = {
    ...draft,
    parts: draft.parts.map((p) => ({ ...p, questions: p.questions.map((q) => (q.id === next.id ? next : q)) })),
  };
  const r = validateExam(raw);
  if (!r.ok) return { ok: false, errors: r.errors };
  const q = originalOf(r.exam, next.id);
  return q ? { ok: true, question: q } : { ok: false, errors: ["Não foi possível conferir a questão."] };
}

/**
 * Registra uma nova versão. Se ela ficar igual à atual, nada muda; se voltar a ser igual
 * ao original, a marca de "alterada" some.
 */
export function recordEdit(edits: ExamEdits, original: Question, next: Question, now: string): ExamEdits {
  const cur = edits[original.id];
  if (same(next, cur?.current ?? original)) return edits;
  const out = { ...edits };
  if (same(next, original)) {
    delete out[original.id];
    return out;
  }
  const previous = cur ? [...cur.previous, cur.current].slice(-MAX_PREVIOUS) : [];
  out[original.id] = { current: next, previous, editedAt: now };
  return out;
}

/** Volta uma versão. Sem versão anterior guardada, volta ao original (a marca some). */
export function undoEdit(edits: ExamEdits, id: string, now: string): ExamEdits {
  const cur = edits[id];
  if (!cur) return edits;
  const out = { ...edits };
  if (cur.previous.length === 0) {
    delete out[id];
    return out;
  }
  out[id] = { current: cur.previous[cur.previous.length - 1], previous: cur.previous.slice(0, -1), editedAt: now };
  return out;
}

/** Descarta todas as alterações da questão e volta ao original. */
export function restoreOriginal(edits: ExamEdits, id: string): ExamEdits {
  if (!edits[id]) return edits;
  const out = { ...edits };
  delete out[id];
  return out;
}
