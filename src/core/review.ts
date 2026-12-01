import type { Exam } from "./schema";
import { allQuestions } from "./score";

/**
 * Visão de um banco só com as questões escolhidas (a tentativa de revisão).
 * Mantém a ordem e as partes originais; partes que ficam vazias saem.
 * Se nenhuma das questões existir mais (o banco foi trocado), devolve o banco inteiro:
 * melhor mostrar a prova toda do que uma tela vazia.
 */
export function subsetExam(exam: Exam, ids: readonly string[] | undefined): Exam {
  if (!ids || ids.length === 0) return exam;
  const keep = new Set(ids);
  const parts = exam.parts
    .map((p) => ({ ...p, questions: p.questions.filter((q) => keep.has(q.id)) }))
    .filter((p) => p.questions.length > 0);
  const view = { ...exam, parts };
  return allQuestions(view).length > 0 ? view : exam;
}
