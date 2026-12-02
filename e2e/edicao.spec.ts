import { expect, test, type Page } from "@playwright/test";
import { answerAndFinish, catalog, expectNoA11yViolations, questionsOf, setTheme } from "./helpers";

const mat = catalog("matematica-8ano.json");
const qs = questionsOf(mat);
const q1 = qs[0];
const q2 = qs[1];
const url = `/prova?id=${mat.id}`;
const card = (page: Page, id: string) => page.locator(`[data-qid="${id}"]`);
const editsKey = `examgen.v1.edits.${mat.id}`;
const stored = (page: Page) => page.evaluate((k) => localStorage.getItem(k), editsKey);

async function openEditor(page: Page, id: string) {
  await card(page, id).getByTestId("edit-open").click();
  await expect(page.getByRole("dialog")).toBeVisible();
}
async function setPrompt(page: Page, text: string) {
  await page.getByRole("dialog").getByRole("textbox", { name: /Enunciado/ }).fill(text);
}
async function save(page: Page) {
  await page.getByTestId("edit-save").click();
}

test.describe("Editar questão", () => {
  test("altera o enunciado, marca 'Alterada por você', sobrevive ao recarregar e volta ao original", async ({ page }) => {
    await page.goto(url);
    await expect(card(page, q1.id).getByTestId("edited-badge")).toHaveCount(0);
    await openEditor(page, q1.id);
    await setPrompt(page, "Enunciado corrigido no teste");
    await save(page);

    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(card(page, q1.id)).toContainText("Enunciado corrigido no teste");
    await expect(card(page, q1.id).getByTestId("edited-badge")).toBeVisible();
    // a primeira alteração não tem "versão anterior": só "Voltar ao original"
    await expect(card(page, q1.id).getByTestId("edit-undo")).toHaveCount(0);
    expect(await stored(page)).toContain("Enunciado corrigido no teste");

    await page.reload();
    await expect(card(page, q1.id)).toContainText("Enunciado corrigido no teste");
    await expect(card(page, q1.id).getByTestId("edited-badge")).toBeVisible();

    await card(page, q1.id).getByTestId("edit-restore").click();
    await page.getByRole("dialog").getByRole("button", { name: "Voltar ao original" }).click();
    await expect(card(page, q1.id)).not.toContainText("Enunciado corrigido no teste");
    await expect(card(page, q1.id).getByTestId("edited-badge")).toHaveCount(0);
    expect(await stored(page)).toBeNull();
  });

  test("desfazer volta uma versão por vez", async ({ page }) => {
    await page.goto(url);
    await openEditor(page, q1.id);
    await setPrompt(page, "Versão A");
    await save(page);
    await openEditor(page, q1.id);
    await setPrompt(page, "Versão B");
    await save(page);
    await expect(card(page, q1.id)).toContainText("Versão B");

    await card(page, q1.id).getByTestId("edit-undo").click();
    await expect(card(page, q1.id)).toContainText("Versão A");
    await expect(card(page, q1.id).getByTestId("edited-badge")).toBeVisible();
    // agora só resta o original: desfazer some e "Voltar ao original" continua
    await expect(card(page, q1.id).getByTestId("edit-undo")).toHaveCount(0);
  });

  test("mudar o gabarito vale na correção (a resposta antiga passa a estar errada)", async ({ page }) => {
    await page.goto(url);
    const wrong = q1.options!.find((o) => o.id !== q1.answer)!;
    await openEditor(page, q1.id);
    await page.getByRole("radio", { name: new RegExp(`alternativa ${wrong.id.toUpperCase()} como a resposta certa`) }).check();
    await save(page);
    await expect(card(page, q1.id).getByTestId("edited-badge")).toBeVisible();

    // quem marca a resposta do arquivo original agora erra essa questão
    await answerAndFinish(page, qs, []);
    await expect(page.getByTestId("result")).toContainText("9 de 10");
  });

  test("editar não apaga as respostas já marcadas", async ({ page }) => {
    await page.goto(url);
    await page.locator(`input[name="${q2.id}"][value="${q2.answer}"]`).check({ force: true });
    await expect(page.getByText(/1 de 10 questões respondidas/)).toBeVisible();
    await openEditor(page, q1.id);
    await setPrompt(page, "Outro enunciado");
    await save(page);
    await page.waitForTimeout(400);
    await expect(page.locator(`input[name="${q2.id}"][value="${q2.answer}"]`)).toBeChecked();
    await expect(page.getByText(/1 de 10 questões respondidas/)).toBeVisible();
  });

  test("recusa o que o importador também recusaria e explica", async ({ page }) => {
    await page.goto(url);
    await openEditor(page, q1.id);
    await setPrompt(page, "   ");
    await save(page);
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByTestId("edit-errors")).toBeVisible();
    await expect(page.getByTestId("edit-errors")).toContainText("enunciado");
    expect(await stored(page)).toBeNull();
    // corrigindo, salva
    await setPrompt(page, "Agora sim");
    await save(page);
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(card(page, q1.id)).toContainText("Agora sim");
  });

  test("cancelar não altera nada; salvar sem mudar também não", async ({ page }) => {
    await page.goto(url);
    await openEditor(page, q1.id);
    await setPrompt(page, "Não vai ficar");
    await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
    await expect(card(page, q1.id)).not.toContainText("Não vai ficar");
    await openEditor(page, q1.id);
    await save(page);
    await expect(card(page, q1.id).getByTestId("edited-badge")).toHaveCount(0);
    expect(await stored(page)).toBeNull();
  });

  test("a questão alterada continua alterada depois de corrigir a prova", async ({ page }) => {
    await page.goto(url);
    await openEditor(page, q1.id);
    await setPrompt(page, "Questão com enunciado novo");
    await save(page);
    await answerAndFinish(page, qs, [0]);
    await expect(card(page, q1.id)).toContainText("Questão com enunciado novo");
  });

  for (const theme of ["light", "dark"] as const) {
    test(`editor aberto (${theme}): sem violações de acessibilidade`, async ({ page }) => {
      await setTheme(page, theme);
      await page.goto(url);
      await openEditor(page, q1.id);
      await expectNoA11yViolations(page);
    });
  }

  test("em 360 px o editor cabe na tela", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await ctx.newPage();
    await page.goto(url);
    await openEditor(page, q1.id);
    const box = (await page.getByRole("dialog").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    await ctx.close();
  });
});
