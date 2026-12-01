import { expect, test } from "@playwright/test";
import { answerAndFinish, catalog, expectNoA11yViolations, questionsOf, setTheme } from "./helpers";

const mat = catalog("matematica-8ano.json");
const qs = questionsOf(mat);

test.describe("Relatório por assunto", () => {
  test("mostra um cartão por assunto (título da parte) e aponta onde começar", async ({ page }) => {
    await page.goto(`/prova?id=${mat.id}`);
    // erra todas as 5 da primeira parte e acerta as da segunda
    await answerAndFinish(page, qs, [0, 1, 2, 3, 4]);
    const report = page.getByTestId("topic-report");
    await expect(report).toBeVisible();
    const rows = report.getByTestId("topic-row");
    await expect(rows).toHaveCount(2);
    await expect(rows.nth(0)).toContainText("Números e álgebra");
    await expect(rows.nth(0)).toContainText("0%");
    await expect(rows.nth(0)).toContainText("Comece por aqui");
    await expect(rows.nth(1)).toContainText("100%");
    await expect(rows.nth(1)).not.toContainText("Comece por aqui");
    await expectNoA11yViolations(page);
  });

  test("tudo certo: sem 'Comece por aqui' e com mensagem de incentivo", async ({ page }) => {
    await page.goto(`/prova?id=${mat.id}`);
    await answerAndFinish(page, qs, []);
    const report = page.getByTestId("topic-report");
    await expect(report).toContainText("Nenhum assunto abaixo de 80%");
    await expect(report).not.toContainText("Comece por aqui");
  });

  test("a segunda prova inteira compara com a anterior ('últimas 2 provas')", async ({ page }) => {
    await page.goto(`/prova?id=${mat.id}`);
    await answerAndFinish(page, qs, [0, 1, 2, 3, 4]);
    // espera o histórico gravar a primeira prova
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes(".history.")).length)).toBe(1);
    await page.getByRole("button", { name: "Refazer prova" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Apagar e refazer" }).click();
    await answerAndFinish(page, qs, []);
    const first = page.getByTestId("topic-row").first();
    // 1ª prova: 0 de 5 pontos; 2ª: 5 de 5 -> somando, 5 de 10 = 50%
    await expect(first).toContainText("100% (5 de 5 pontos)");
    await expect(first).toContainText("últimas 2 provas: 50%");
  });

  test("a revisão (só as erradas) não mostra o relatório por assunto", async ({ page }) => {
    await page.goto(`/prova?id=${mat.id}`);
    await answerAndFinish(page, qs, [0, 1]);
    await page.getByTestId("redo-wrong").click();
    await page.getByRole("dialog").getByRole("button", { name: "Começar a revisão" }).click();
    await answerAndFinish(page, [qs[0], qs[1]], []);
    await expect(page.getByTestId("topic-report")).toHaveCount(0);
  });

  test("tema escuro: relatório sem violações de acessibilidade", async ({ page }) => {
    await setTheme(page, "dark");
    await page.goto(`/prova?id=${mat.id}`);
    await answerAndFinish(page, qs, [0, 6]);
    await expect(page.getByTestId("topic-report")).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
