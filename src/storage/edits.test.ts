import { beforeEach, describe, expect, it } from "vitest";
import { validateExam, type McQuestion } from "@/core/schema";
import { templateExam } from "@/core/template";
import { loadEdits, parseEdits, removeEdits, saveEdits } from "./edits";
import { removeFromLibrary, saveToLibrary } from "./library";

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  const ls = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
  (globalThis as any).window = { localStorage: ls };
});

const r = validateExam(structuredClone(templateExam));
if (!r.ok) throw new Error("fixture");
const q = r.exam.parts[0].questions[0] as McQuestion;
const edit = { current: { ...q, prompt: "novo" } as McQuestion, previous: [], editedAt: "x" };

describe("edições guardadas", () => {
  it("grava, lê e apaga a chave quando não sobra nada", () => {
    expect(saveEdits("b", { q01: edit })).toBe(true);
    expect(loadEdits("b").q01.current).toMatchObject({ prompt: "novo" });
    saveEdits("b", {});
    expect(store.size).toBe(0);
  });
  it("descarta entrada inválida ou com id diferente da chave", () => {
    const e = parseEdits({ q01: edit, q02: edit, lixo: 1, outro: { current: { type: "open" } } });
    expect(Object.keys(e)).toEqual(["q01"]);
    expect(parseEdits(null)).toEqual({});
    expect(parseEdits([1])).toEqual({});
  });
  it("remover o banco da biblioteca leva as alterações junto", () => {
    saveToLibrary(r.exam);
    saveEdits(r.exam.id, { q01: edit });
    removeFromLibrary(r.exam.id);
    expect(loadEdits(r.exam.id)).toEqual({});
    saveEdits("x", { q01: edit });
    removeEdits("x");
    expect(loadEdits("x")).toEqual({});
  });
});
