import { describe, expect, it } from "vitest";
import { validateExam, type Exam } from "./schema";
import { templateExam } from "./template";
import { mergeTopicScores, startHere, toScores, topicOf, topicPercent, topicStats, WEAK_BELOW } from "./topics";

function build(mutate: (e: any) => void): Exam {
  const raw = structuredClone(templateExam) as any;
  mutate(raw);
  const r = validateExam(raw);
  if (!r.ok) throw new Error("fixture inválida");
  return r.exam;
}

// duas partes: "Frações" (q01 mc, q02 mc) e a parte "Geometria" sem topic (q03 mc, q04 open)
const exam = build((e) => {
  const [q1, q2, q3] = e.parts[0].questions;
  q1.topic = "Frações";
  q2.topic = "  Frações  ";
  const mc3 = { ...structuredClone(q1), id: "q04", topic: undefined };
  delete mc3.topic;
  e.parts = [
    { id: "p1", title: "Parte um", questions: [q1, q2] },
    { id: "p2", title: "Geometria", questions: [mc3, { ...q3, topic: undefined }] },
  ];
});
const [qa, qb] = exam.parts[0].questions;
const [qc, qd] = exam.parts[1].questions;

describe("topicOf", () => {
  it("usa o topic (sem espaços nas pontas) e, sem ele, o título da parte", () => {
    expect(topicOf(qb, exam.parts[0])).toBe("Frações");
    expect(topicOf(qc, exam.parts[1])).toBe("Geometria");
  });
  it("topic vazio vale como ausente e topic longo é cortado em 60", () => {
    const e = build((x) => {
      x.parts[0].questions[0].topic = "   ";
      x.parts[0].questions[1].topic = "x".repeat(80);
    });
    expect(e.parts[0].questions[0].topic).toBeUndefined();
    expect(e.parts[0].questions[1].topic).toHaveLength(60);
  });
});

describe("topicStats", () => {
  it("soma pontos por assunto e deixa discursiva sem nota como pendente", () => {
    const answers = { [qa.id]: (qa as any).answer, [qb.id]: "errada", [qc.id]: (qc as any).answer, [qd.id]: "texto" };
    const s = topicStats(exam, answers, {});
    expect(s.map((x) => x.topic)).toEqual(["Frações", "Geometria"]);
    expect(s[0]).toMatchObject({ questions: 2, earned: 1, max: 2, pending: 0 });
    // Geometria: mc certa (1/1) + discursiva respondida sem nota (fora da conta)
    expect(s[1]).toMatchObject({ questions: 2, earned: 1, max: 1, pending: 1 });
  });
  it("discursiva corrigida entra com os pontos; sem resposta vale 0 da rubrica", () => {
    const withGrade = topicStats(exam, { [qd.id]: "texto" }, { [qd.id]: { points: 2 } });
    expect(withGrade[1]).toMatchObject({ earned: 2, max: 1 + 3, pending: 0 });
    const blank = topicStats(exam, {}, {});
    expect(blank[1]).toMatchObject({ earned: 0, max: 1 + 3 });
  });
  it("percentual é null enquanto nada foi corrigido", () => {
    expect(topicPercent({ earned: 0, max: 0 })).toBeNull();
    expect(topicPercent({ earned: 1, max: 3 })).toBe(33);
  });
});

describe("startHere", () => {
  const s = (topic: string, earned: number, max: number) => ({ topic, earned, max, questions: 1, pending: 0 });
  it("lista só o que está abaixo do limite, do pior para o melhor, no máximo 2", () => {
    const stats = [s("A", 9, 10), s("B", 2, 10), s("C", 5, 10), s("D", 6, 10)];
    expect(startHere(stats)).toEqual(["B", "C"]);
    expect(startHere(stats, 3)).toEqual(["B", "C", "D"]);
  });
  it("nada abaixo do limite = lista vazia; assunto sem correção não entra", () => {
    expect(startHere([s("A", WEAK_BELOW, 100)])).toEqual([]);
    expect(startHere([s("A", 0, 0)])).toEqual([]);
  });
});

describe("mergeTopicScores / toScores", () => {
  it("soma pontos (e não médias de percentuais)", () => {
    const m = mergeTopicScores([
      [{ topic: "A", earned: 1, max: 1 }],
      [{ topic: "A", earned: 0, max: 9 }, { topic: "B", earned: 2, max: 2 }],
    ]);
    expect(m).toEqual([
      { topic: "A", earned: 1, max: 10 },
      { topic: "B", earned: 2, max: 2 },
    ]);
  });
  it("toScores ignora assuntos sem pontos contados", () => {
    expect(toScores([{ topic: "A", earned: 0, max: 0, questions: 1, pending: 1 }])).toEqual([]);
  });
});
