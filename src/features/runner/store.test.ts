import { describe, expect, it } from "vitest";
import { storeFor } from "./store";

describe("store da prova", () => {
  it("um store por prova, sem misturar respostas", () => {
    const a = storeFor("a");
    const b = storeFor("b");
    a.getState().setAnswer("q1", "c");
    expect(a.getState().attempt.answers).toEqual({ q1: "c" });
    expect(b.getState().attempt.answers).toEqual({});
    expect(storeFor("a")).toBe(a);
  });
  it("finish trava e reset começa de novo", () => {
    const s = storeFor("x");
    s.getState().setAnswer("q1", "a");
    s.getState().finish();
    expect(s.getState().attempt.finished).toBe(true);
    s.getState().reset();
    expect(s.getState().attempt.finished).toBe(false);
    expect(s.getState().attempt.answers).toEqual({});
  });

  it("embaralhar e cronômetro: só antes da primeira resposta; a semente se mantém ao ligar o cronômetro", () => {
    const s = storeFor("opts");
    s.getState().setOption("shuffle", true);
    const seed = s.getState().attempt.shuffleSeed;
    expect(seed).toBeTypeOf("number");
    s.getState().setOption("timer", true);
    expect(s.getState().attempt.shuffleSeed).toBe(seed);
    expect(s.getState().attempt.timer).toBe(true);
    s.getState().setOption("shuffle", false);
    expect(s.getState().attempt.shuffleSeed).toBeUndefined();
    expect(s.getState().attempt.timer).toBe(true);
    s.getState().setOption("shuffle", true);
    s.getState().setAnswer("q1", "a");
    s.getState().setOption("shuffle", false); // travado depois de responder
    s.getState().setOption("timer", false);
    expect(s.getState().attempt.shuffleSeed).toBeTypeOf("number");
    expect(s.getState().attempt.timer).toBe(true);
  });
  it("finish leva o relógio para a tentativa só quando o cronômetro está ligado", () => {
    const on = storeFor("clk1");
    on.getState().setOption("timer", true);
    on.setState({ clock: 95 });
    on.getState().finish();
    expect(on.getState().attempt.elapsedSec).toBe(95);
    const off = storeFor("clk2");
    off.setState({ clock: 50 });
    off.getState().finish();
    expect(off.getState().attempt.elapsedSec).toBeUndefined();
  });
  it("reset zera o relógio e as opções", () => {
    const s = storeFor("clk3");
    s.getState().setOption("timer", true);
    s.setState({ clock: 10 });
    s.getState().reset();
    expect(s.getState().clock).toBe(0);
    expect(s.getState().attempt.timer).toBeUndefined();
  });
});
