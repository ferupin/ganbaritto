import { describe, expect, it } from "vitest";
import { applyEdits, checkEdit, MAX_PREVIOUS, originalOf, recordEdit, restoreOriginal, undoEdit, type ExamEdits } from "./edits";
import { validateExam, type Exam, type McQuestion, type Question } from "./schema";
import { templateExam } from "./template";

const r = validateExam(structuredClone(templateExam));
if (!r.ok) throw new Error("fixture");
const exam: Exam = r.exam;
const orig = originalOf(exam, "q01") as McQuestion;
const v = (n: number): Question => ({ ...orig, prompt: `versão ${n}` });
const T = "2026-12-02T10:00:00.000Z";

describe("applyEdits", () => {
  it("sem alterações devolve o mesmo banco", () => {
    expect(applyEdits(exam, {})).toBe(exam);
  });
  it("troca só a questão alterada e não mexe no banco original", () => {
    const edits: ExamEdits = { q01: { current: v(1), previous: [], editedAt: T } };
    const out = applyEdits(exam, edits);
    expect((originalOf(out, "q01") as McQuestion).prompt).toBe("versão 1");
    expect(originalOf(out, "q02")).toBe(originalOf(exam, "q02"));
    expect((originalOf(exam, "q01") as McQuestion).prompt).toBe(orig.prompt);
  });
  it("ignora alteração com tipo diferente do original", () => {
    const open = originalOf(exam, "q03")!;
    const out = applyEdits(exam, { q01: { current: { ...open, id: "q01" } as Question, previous: [], editedAt: T } });
    expect(out).toBe(exam);
  });
});

describe("recordEdit / undoEdit / restoreOriginal", () => {
  it("primeira alteração não tem versão anterior; a segunda guarda a primeira", () => {
    const e1 = recordEdit({}, orig, v(1), T);
    expect(e1.q01.previous).toEqual([]);
    const e2 = recordEdit(e1, orig, v(2), T);
    expect(e2.q01.previous).toEqual([v(1)]);
    expect((e2.q01.current as McQuestion).prompt).toBe("versão 2");
  });
  it("desfazer volta uma versão por vez e, na última, volta ao original", () => {
    let e = recordEdit(recordEdit({}, orig, v(1), T), orig, v(2), T);
    e = undoEdit(e, "q01", T);
    expect((e.q01.current as McQuestion).prompt).toBe("versão 1");
    e = undoEdit(e, "q01", T);
    expect(e.q01).toBeUndefined();
  });
  it("salvar igual ao que já está não muda nada; igual ao original tira a marca", () => {
    const e1 = recordEdit({}, orig, v(1), T);
    expect(recordEdit(e1, orig, v(1), T)).toBe(e1);
    expect(recordEdit(e1, orig, orig, T).q01).toBeUndefined();
    expect(recordEdit({}, orig, orig, T)).toEqual({});
  });
  it("voltar ao original descarta tudo", () => {
    const e = recordEdit(recordEdit({}, orig, v(1), T), orig, v(2), T);
    expect(restoreOriginal(e, "q01")).toEqual({});
  });
  it("guarda no máximo MAX_PREVIOUS versões anteriores", () => {
    let e: ExamEdits = {};
    for (let i = 1; i <= MAX_PREVIOUS + 5; i++) e = recordEdit(e, orig, v(i), T);
    expect(e.q01.previous).toHaveLength(MAX_PREVIOUS);
    expect((e.q01.previous.at(-1) as McQuestion).prompt).toBe(`versão ${MAX_PREVIOUS + 4}`);
  });
});

describe("checkEdit", () => {
  it("aceita uma alteração válida e devolve a questão normalizada", () => {
    const r = checkEdit(exam, {}, { ...orig, topic: "  Frações  " } as Question);
    expect(r.ok && (r.question as McQuestion).topic).toBe("Frações");
  });
  it("recusa gabarito que não existe, enunciado vazio e id/tipo trocados", () => {
    expect(checkEdit(exam, {}, { ...orig, answer: "z" } as Question).ok).toBe(false);
    expect(checkEdit(exam, {}, { ...orig, prompt: "  " } as Question).ok).toBe(false);
    expect(checkEdit(exam, {}, { ...orig, id: "nao-existe" } as Question).ok).toBe(false);
    expect(checkEdit(exam, {}, { ...(originalOf(exam, "q03") as Question), id: "q01" } as Question).ok).toBe(false);
  });
  it("recusa barra de LaTeX não dobrada (como no importador)", () => {
    const bad = { ...orig, prompt: "Quanto é \u000crac{1}{2}?" } as Question;
    expect(checkEdit(exam, {}, bad).ok).toBe(false);
  });
});
