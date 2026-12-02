import { expect, test } from "@playwright/test";
import { answerAndFinish, catalog, expectNoA11yViolations, findOverflowCulprits, questionsOf, setTheme } from "./helpers";

const mat = catalog("matematica-8ano.json");
const qs = questionsOf(mat);
const url = `/prova?id=${mat.id}`;

/** Ids das alternativas na ordem em que aparecem na tela, por questão. */
async function shownOrder(page: import("@playwright/test").Page) {
  return page.locator(".question").evaluateAll((els) =>
    els.map((e) => ({
      id: e.getAttribute("data-qid"),
      values: Array.from(e.querySelectorAll("input[type=radio]")).map((i) => (i as HTMLInputElement).value),
      letters: Array.from(e.querySelectorAll(".option-letter")).map((l) => l.textContent),
    })),
  );
}

test.describe("Embaralhar alternativas", () => {
  test("troca a ordem, refaz as letras A–D na tela e o gabarito continua valendo", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("checkbox", { name: /Embaralhar as alternativas/ }).check();
    const order = await shownOrder(page);
    for (const q of order) {
      expect(q.letters).toEqual(["A", "B", "C", "D"]);
      expect([...q.values].sort()).toEqual(["a", "b", "c", "d"]);
    }
    // ao menos uma questão mudou de ordem
    expect(order.some((q) => q.values.join("") !== "abcd")).toBe(true);
    // acertar pelo id continua dando 10 de 10
    await answerAndFinish(page, qs, []);
    await expect(page.getByTestId("result")).toContainText("10 de 10");
  });

  test("a ordem não muda ao recarregar, o modo trava e aparece a etiqueta", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("checkbox", { name: /Embaralhar as alternativas/ }).check();
    const before = await shownOrder(page);
    const q = qs[0];
    await page.locator(`input[name="${q.id}"][value="${q.answer}"]`).check({ force: true });
    await expect(page.getByRole("checkbox", { name: /Embaralhar/ })).toHaveCount(0);
    await expect(page.getByTestId("shuffle-badge")).toBeVisible();
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).some((k) => k.includes(".attempt.")))).toBe(true);
    await page.waitForTimeout(500);
    await page.reload();
    await page.getByTestId("shuffle-badge").waitFor();
    expect(await shownOrder(page)).toEqual(before);
  });

  test("sem marcar a opção, a ordem é a do arquivo", async ({ page }) => {
    await page.goto(url);
    for (const q of await shownOrder(page)) expect(q.values.join("")).toBe("abcd");
  });
});

test.describe("Cronômetro", () => {
  test("conta, pausa, entra no resultado e no histórico", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("checkbox", { name: /Mostrar cronômetro/ }).check();
    const value = page.getByTestId("run-timer-value");
    await expect(value).toBeVisible();
    await expect(value).toHaveText(/^00:0[1-9]$/, { timeout: 6000 });

    await page.getByRole("button", { name: "Pausar" }).click();
    const paused = await value.textContent();
    await page.waitForTimeout(2200);
    expect(await value.textContent()).toBe(paused);
    await expect(page.getByTestId("run-timer")).toContainText("pausado");

    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(value).not.toHaveText(paused!, { timeout: 4000 });

    await answerAndFinish(page, qs, []);
    await expect(page.getByTestId("run-timer")).toHaveCount(0);
    await expect(page.getByTestId("result-time")).toContainText(/Tempo de prova: \d+ s/);
    await page.getByText(/Histórico de tentativas/).click();
    await expect(page.locator("details ol li").first()).toContainText(/\d+ s/);
  });

  test("sem ligar, não há cronômetro nem tempo no resultado", async ({ page }) => {
    await page.goto(url);
    await expect(page.getByTestId("run-timer")).toHaveCount(0);
    await answerAndFinish(page, qs, []);
    await expect(page.getByTestId("result-time")).toHaveCount(0);
  });

  test("o tempo sobrevive ao recarregar a página", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("checkbox", { name: /Mostrar cronômetro/ }).check();
    const q = qs[0];
    await page.locator(`input[name="${q.id}"][value="${q.answer}"]`).check({ force: true });
    await page.waitForTimeout(2500);
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    await page.waitForTimeout(500);
    await page.reload();
    const value = page.getByTestId("run-timer-value");
    await expect(value).toBeVisible();
    await expect(value).not.toHaveText("00:00");
  });
});

for (const theme of ["light", "dark"] as const) {
  test(`opções antes de começar (${theme}): sem violações de acessibilidade`, async ({ page }) => {
    await setTheme(page, theme);
    await page.goto(url);
    await page.getByRole("checkbox", { name: /Mostrar cronômetro/ }).check();
    await expectNoA11yViolations(page);
  });
}

test("em 360 px, com as opções ligadas e o cronômetro na barra, não há rolagem horizontal", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.getByRole("checkbox", { name: /Embaralhar as alternativas/ }).check();
  await page.getByRole("checkbox", { name: /Mostrar cronômetro/ }).check();
  const q = qs[0];
  await page.locator(`input[name="${q.id}"][value="${q.answer}"]`).check({ force: true });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  const culprits = w.sw > w.iw ? await findOverflowCulprits(page) : null;
  expect(w.sw, JSON.stringify(culprits)).toBeLessThanOrEqual(w.iw);
  await ctx.close();
});
