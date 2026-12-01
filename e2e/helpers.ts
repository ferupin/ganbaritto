import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const catalog = (file: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "src/exams/catalog", file), "utf8"));

type Q = { id: string; type: string; answer?: string; options?: { id: string }[] };
export const questionsOf = (exam: { parts: { questions: Q[] }[] }): Q[] => exam.parts.flatMap((p) => p.questions);

/** Falha o teste se o axe achar violação WCAG A/AA na página atual. */
export async function expectNoA11yViolations(page: Page) {
  await page.waitForTimeout(500); // deixa transições de cor terminarem
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const found = await page.evaluate(async () => {
    // @ts-expect-error axe vem do script injetado
    const r = await axe.run(document, { runOnly: ["wcag2a", "wcag2aa"] });
    return r.violations.map((v: any) => `${v.id}: ${v.nodes.length} (${v.nodes[0].target.join(" ")})`);
  });
  expect(found, "violações de acessibilidade").toEqual([]);
}

export const setTheme = (page: Page, theme: "light" | "dark") =>
  page.addInitScript((th) => localStorage.setItem("examgen.v1.theme", th), theme);

/** Marca as respostas certas (ou erra as posições em `wrong`) e finaliza a prova. */
export async function answerAndFinish(page: Page, qs: Q[], wrong: number[] = []) {
  for (const [i, q] of qs.entries()) {
    if (q.type !== "multiple_choice") continue;
    const pick = wrong.includes(i) ? q.options!.find((o) => o.id !== q.answer)!.id : q.answer!;
    // se a página ainda não terminou de carregar, o clique é ignorado: tenta de novo até marcar
    const radio = page.locator(`input[name="${q.id}"][value="${pick}"]`);
    await expect(async () => {
      await radio.check({ force: true, timeout: 2000 });
    }).toPass({ timeout: 10_000 });
  }
  await page.getByRole("button", { name: "Finalizar e corrigir" }).click();
  await page.getByTestId("result").waitFor();
}

/**
 * Descobre quem causa rolagem horizontal: esconde cada elemento (um por vez) e anota
 * os que fazem o scrollWidth voltar ao tamanho da tela. Só roda quando há excesso.
 */
export async function findOverflowCulprits(page: Page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    const W = de.clientWidth;
    const base = de.scrollWidth;
    if (base <= W) return { base, W, culprits: [] as string[] };
    const culprits: string[] = [];
    const describe = (el: Element) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const chain: string[] = [];
      for (let p: Element | null = el, i = 0; p && i < 4; p = p.parentElement, i++) {
        chain.push(`${p.tagName.toLowerCase()}.${(p.getAttribute("class") ?? "").slice(0, 28)}`);
      }
      return `${chain.join(" < ")} | L=${r.left.toFixed(2)} R=${r.right.toFixed(2)} W=${r.width.toFixed(2)} pos=${cs.position} tr=${cs.transform === "none" ? "-" : "sim"} ov=${cs.overflowX}`;
    };
    for (const el of Array.from(document.body.querySelectorAll("*"))) {
      const h = el as HTMLElement;
      if (!h.style) continue;
      const old = h.style.display;
      h.style.display = "none";
      const now = de.scrollWidth;
      h.style.display = old;
      if (now < base) culprits.push(`-${base - now}px ${describe(el)}`);
    }
    return { base, W, culprits: culprits.slice(0, 10) };
  });
}
