import { expect, test } from "@playwright/test";
import { answerAndFinish, catalog, expectNoA11yViolations, questionsOf } from "./helpers";

const mat = catalog("matematica-8ano.json");
const qs = questionsOf(mat);
const url = `/prova?id=${mat.id}`;

test.describe("Ciclo de aprender: refazer só as que errei e modo estudo", () => {
  test("refaz só as erradas, mantém a numeração, marca no histórico e não vira 'última prova'", async ({ page }) => {
    await page.goto(url);
    const wrong = [0, 2, 5, 8];
    await answerAndFinish(page, qs, wrong);

    await page.getByTestId("redo-wrong").click();
    await page.getByRole("dialog").getByRole("button", { name: "Começar a revisão" }).click();

    await expect(page.getByTestId("review-banner")).toContainText("4 questão");
    const ids = await page.locator(".question").evaluateAll((els) => els.map((e) => e.getAttribute("data-qid")));
    expect(ids).toEqual(wrong.map((i) => qs[i].id));
    await expect(page.getByText("0 de 4 questões respondidas")).toBeVisible();
    // numeração da prova original (a 1ª revisada é a nº 1; a 2ª é a nº 3)
    await expect(page.locator(".question").nth(1)).toContainText("3");

    await answerAndFinish(page, wrong.map((i) => qs[i]));
    await expect(page.getByTestId("result")).toContainText("4 de 4");
    await expect(page.getByTestId("result")).toContainText("Nada a refazer");

    await page.getByText(/Histórico de tentativas/).click();
    await expect(page.getByText("revisão", { exact: true })).toBeVisible();

    // a biblioteca continua mostrando a prova inteira (6/10 acertos...), não a revisão de 100%
    await page.goto("/");
    await page.getByText("Exemplos para conhecer").click();
    const card = page.locator(".card-cream", { hasText: mat.title }).first();
    await expect(card).not.toContainText("100%");
  });

  test("modo estudo: corrige na hora, trava a questão e trava o modo; histórico marca estudo", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("radio", { name: "Modo estudo" }).check({ force: true });
    const q = qs[0];
    const wrongOpt = q.options!.find((o) => o.id !== q.answer)!.id;
    await page.locator(`input[name="${q.id}"][value="${wrongOpt}"]`).check({ force: true });

    const card = page.locator(`[data-qid="${q.id}"]`);
    await expect(card).toContainText("Explicação");
    await expect(card.locator(".option-correct")).toHaveCount(1);
    await expect(card.locator(`input[value="${q.answer}"]`)).toBeDisabled();
    await expect(page.getByTestId("mode-badge")).toHaveText("Modo estudo");
    await expect(page.getByTestId("run-mode")).toHaveCount(0);

  });

  test("prova normal não revela nada antes de finalizar e o histórico não tem marcas", async ({ page }) => {
    await page.goto(url);
    const q2 = qs[1];
    await page.locator(`input[name="${q2.id}"][value="${q2.answer}"]`).check({ force: true });
    await expect(page.locator(`[data-qid="${q2.id}"]`)).not.toContainText("Explicação");

    // finaliza a prova normal e confere o histórico sem marcas
    await page.getByRole("button", { name: "Finalizar e corrigir" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Finalizar mesmo assim" }).click();
    await page.getByTestId("result").waitFor();
    await page.getByText(/Histórico de tentativas/).click();
    await expect(page.getByText("estudo", { exact: true })).toHaveCount(0);
  });

  test("modo estudo finalizado aparece marcado no histórico e a página não tem violações", async ({ page }) => {
    await page.goto(url);
    await page.getByRole("radio", { name: "Modo estudo" }).check({ force: true });
    await answerAndFinish(page, qs);
    await page.getByText(/Histórico de tentativas/).click();
    await expect(page.getByText("estudo", { exact: true })).toBeVisible();
    await expectNoA11yViolations(page);
  });
});
