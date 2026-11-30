import { describe, expect, it } from "vitest";
import { subsetExam } from "./review";
import { validateExam, type Exam } from "./schema";
import { allQuestions } from "./score";
import { templateExam } from "./template";

const parsed = validateExam(templateExam);
if (!parsed.ok) throw new Error("template inválido");
const exam: Exam = parsed.exam;
const ids = allQuestions(exam).map((q) => q.id);

describe("subsetExam", () => {
  it("sem ids devolve o banco inteiro", () => {
    expect(subsetExam(exam, undefined)).toBe(exam);
    expect(subsetExam(exam, [])).toBe(exam);
  });
  it("mantém só as questões pedidas, na ordem original", () => {
    const pick = [ids[ids.length - 1], ids[0]];
    const view = subsetExam(exam, pick);
    expect(allQuestions(view).map((q) => q.id)).toEqual(ids.filter((i) => pick.includes(i)));
  });
  it("remove partes que ficam vazias", () => {
    const view = subsetExam(exam, [ids[0]]);
    expect(view.parts.every((p) => p.questions.length > 0)).toBe(true);
  });
  it("ids que não existem mais: volta ao banco inteiro", () => {
    expect(subsetExam(exam, ["nao-existe"])).toBe(exam);
  });
});
