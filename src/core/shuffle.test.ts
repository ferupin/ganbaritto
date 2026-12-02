import { describe, expect, it } from "vitest";
import { validateExam, type McQuestion } from "./schema";
import { canShuffle, optionOrder } from "./shuffle";
import { templateExam } from "./template";
import { formatClock, formatDuration } from "./time";

function mc(over: Partial<McQuestion> = {}): McQuestion {
  const r = validateExam(structuredClone(templateExam));
  if (!r.ok) throw new Error("fixture");
  const q = r.exam.parts[0].questions.find((x) => x.type === "multiple_choice") as McQuestion;
  return { ...q, ...over };
}

describe("optionOrder", () => {
  const q = mc();
  it("sem semente devolve a ordem do arquivo", () => {
    expect(optionOrder(q, undefined)).toBe(q.options);
  });
  it("com a mesma semente a ordem é sempre a mesma (retomar não muda nada)", () => {
    const a = optionOrder(q, 12345).map((o) => o.id);
    const b = optionOrder(q, 12345).map((o) => o.id);
    expect(a).toEqual(b);
  });
  it("é uma permutação: mesmos ids, mesmos textos, gabarito intacto", () => {
    for (const seed of [1, 2, 99, 2 ** 30]) {
      const out = optionOrder(q, seed);
      expect(out.map((o) => o.id).sort()).toEqual(q.options.map((o) => o.id).sort());
      for (const o of out) expect(q.options.find((x) => x.id === o.id)?.text).toBe(o.text);
    }
    expect(q.options.some((o) => o.id === q.answer)).toBe(true);
  });
  it("sementes diferentes produzem ordens diferentes (em algum ponto)", () => {
    const orders = new Set(Array.from({ length: 30 }, (_, i) => optionOrder(q, i).map((o) => o.id).join("")));
    expect(orders.size).toBeGreaterThan(5);
  });
  it("não altera o array original", () => {
    const before = q.options.map((o) => o.id).join("");
    optionOrder(q, 7);
    expect(q.options.map((o) => o.id).join("")).toBe(before);
  });
});

describe("canShuffle", () => {
  it("embaralha questão comum", () => {
    expect(canShuffle(mc())).toBe(true);
  });
  it("não embaralha quando uma alternativa depende da ordem", () => {
    const q = mc();
    for (const text of ["Todas as anteriores", "Nenhuma das alternativas", "As alternativas A e B estão corretas", "A e C são corretas"]) {
      const bad = { ...q, options: q.options.map((o, i) => (i === 3 ? { ...o, text } : o)) };
      expect(canShuffle(bad), text).toBe(false);
    }
  });
  it("não embaralha quando a explicação cita uma letra", () => {
    expect(canShuffle(mc({ explanation: "A alternativa C está errada porque..." }))).toBe(false);
    expect(canShuffle(mc({ explanation: "A letra b é a correta." }))).toBe(false);
  });
  it("frases comuns que só parecem citar letra não bloqueiam", () => {
    expect(canShuffle(mc({ explanation: "A resposta correta é a que fala de fotossíntese." }))).toBe(true);
    expect(canShuffle(mc({ explanation: "Em B, a conta não fecha; a opção certa usa a regra de três." }))).toBe(true);
  });
});

describe("tempo", () => {
  it("formatClock", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(3725)).toBe("1:02:05");
    expect(formatClock(-3)).toBe("00:00");
  });
  it("formatDuration", () => {
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(750)).toBe("12 min 30 s");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(3900)).toBe("1 h 05 min");
  });
});
