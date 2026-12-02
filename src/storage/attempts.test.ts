import { describe, expect, it } from "vitest";
import { AttemptSchema, HistoryEntrySchema, newAttempt } from "./attempts";

describe("tentativa: campos novos (modo estudo e revisão)", () => {
  it("tentativa antiga, sem os campos novos, continua válida", () => {
    const r = AttemptSchema.safeParse({
      attemptId: "a",
      answers: { q1: "a" },
      grades: {},
      finished: true,
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.mode).toBeUndefined();
      expect(r.data.only).toBeUndefined();
    }
  });
  it("newAttempt guarda só o que foi pedido", () => {
    expect(newAttempt().only).toBeUndefined();
    expect(newAttempt().mode).toBeUndefined();
    expect(newAttempt({ mode: "normal" }).mode).toBeUndefined();
    expect(newAttempt({ mode: "study" }).mode).toBe("study");
    expect(newAttempt({ only: ["q2", "q5"] }).only).toEqual(["q2", "q5"]);
    expect(newAttempt({ only: [] }).only).toBeUndefined();
  });
  it("valores estragados viram 'sem modo' e 'prova inteira', sem derrubar a tentativa", () => {
    const r = AttemptSchema.safeParse({
      attemptId: "a",
      answers: {},
      grades: {},
      finished: false,
      updatedAt: "x",
      mode: "banana",
      only: "q1",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.mode).toBeUndefined();
      expect(r.data.only).toBeUndefined();
    }
  });
});

describe("histórico: marcas de revisão e estudo", () => {
  const base = {
    attemptId: "a",
    date: "2026-01-01T00:00:00.000Z",
    hits: 1,
    objectiveTotal: 2,
    objectivePercent: 50,
    earned: 1,
    max: 2,
    percent: 50,
    final: true,
  };
  it("entrada antiga continua válida", () => {
    const r = HistoryEntrySchema.safeParse(base);
    expect(r.success).toBe(true);
  });
  it("aceita review e study", () => {
    const r = HistoryEntrySchema.safeParse({ ...base, review: true, study: true });
    expect(r.success && r.data.review && r.data.study).toBe(true);
  });
});

describe("histórico: pontos por assunto", () => {
  const base = {
    attemptId: "a",
    date: "2026-01-01T00:00:00.000Z",
    hits: 1,
    objectiveTotal: 2,
    objectivePercent: 50,
    earned: 1,
    max: 2,
    percent: 50,
    final: true,
  };
  it("entrada antiga, sem topics, continua válida", () => {
    const r = HistoryEntrySchema.safeParse(base);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.topics).toBeUndefined();
  });
  it("guarda topics e descarta valor estragado sem derrubar a entrada", () => {
    const ok = HistoryEntrySchema.parse({ ...base, topics: [{ topic: "A", earned: 1, max: 2 }] });
    expect(ok.topics).toEqual([{ topic: "A", earned: 1, max: 2 }]);
    const bad = HistoryEntrySchema.safeParse({ ...base, topics: "x" });
    expect(bad.success).toBe(true);
    if (bad.success) expect(bad.data.topics).toBeUndefined();
  });
});

describe("tentativa: embaralhar e cronômetro", () => {
  it("tentativa antiga, sem os campos novos, continua válida", () => {
    const r = AttemptSchema.safeParse({ attemptId: "a", answers: {}, grades: {}, finished: false, updatedAt: "x" });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.shuffleSeed).toBeUndefined();
      expect(r.data.timer).toBeUndefined();
      expect(r.data.elapsedSec).toBeUndefined();
    }
  });
  it("valores estragados viram ausentes, sem derrubar a tentativa", () => {
    const r = AttemptSchema.parse({
      attemptId: "a", answers: {}, grades: {}, finished: false, updatedAt: "x",
      shuffleSeed: "x", timer: "sim", elapsedSec: -5,
    });
    expect(r.shuffleSeed).toBeUndefined();
    expect(r.timer).toBeUndefined();
    expect(r.elapsedSec).toBeUndefined();
  });
  it("guarda semente, cronômetro e tempo", () => {
    const r = AttemptSchema.parse({
      attemptId: "a", answers: {}, grades: {}, finished: false, updatedAt: "x",
      shuffleSeed: 42, timer: true, elapsedSec: 90,
    });
    expect(r).toMatchObject({ shuffleSeed: 42, timer: true, elapsedSec: 90 });
  });
});
