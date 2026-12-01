import { expect, test } from "@playwright/test";
import { expectNoA11yViolations, setTheme } from "./helpers";

test.describe("navegação e visual", () => {
  test("home: exemplos fechados, versões no rodapé (não no topo) e Dados só no menu", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("details.disclosure")).toBeVisible();
    expect(await page.locator("details.disclosure").evaluate((d: HTMLDetailsElement) => d.open)).toBe(false);
    await expect(page.locator("header").getByRole("link", { name: /Versões/ })).toHaveCount(0);
    await expect(page.locator("footer").getByRole("link", { name: /Versões e mudanças/ })).toBeVisible();
    // Dados e backup mora só no menu do topo (não se repete no rodapé)
    await expect(page.locator("footer").getByRole("link", { name: /Dados/ })).toHaveCount(0);
    await expect(page.locator("header nav").getByRole("link", { name: /Dados/ })).toBeVisible();
  });

  test("menu: bandeja sem contorno e traço no hover; 'Dados' só destaca com motivo", async ({ page }) => {
    await page.goto("/");
    const dados = page.locator("header nav").getByRole("link", { name: /Dados/ });
    const imp = page.locator("header nav").getByRole("link", { name: "Importar" });
    await expect(dados).toBeVisible();
    const css = (l: typeof dados, prop: string) => l.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
    expect(await css(imp, "border-top-width")).toBe("0px");
    // sem nada a perder: "Dados" fica igual aos outros itens
    expect(await css(dados, "background-color")).toBe(await css(imp, "background-color"));
    expect(await css(imp, "background-size")).toMatch(/^0(px|%) /);
    await imp.hover();
    await page.waitForTimeout(450);
    expect(await css(imp, "background-size")).not.toMatch(/^0(px|%) /);

    // com um banco próprio e sem backup: "Dados" acende em âmbar e avisa por texto
    await page.evaluate(() => {
      const exam = { id: "x", title: "X", parts: [] };
      localStorage.setItem("examgen.v1.library", JSON.stringify([exam]));
    });
    await page.reload();
    await expect(dados).toContainText("faça um backup");
    expect(await css(dados, "background-color")).not.toBe(await css(imp, "background-color"));
  });

  test("rodapé tem o link do GitHub para o repositório", async ({ page }) => {
    await page.goto("/");
    const gh = page.locator("footer").getByRole("link", { name: /GitHub/ });
    await expect(gh).toHaveAttribute("href", "https://github.com/ferupin/ganbaritto");
    await expect(gh).toHaveAttribute("rel", /noopener/);
  });

  test("barra de ações: sombra só enquanto flutua e some ao encaixar", async ({ page }) => {
    await page.setViewportSize({ width: 1100, height: 500 });
    await page.goto("/criar");
    const bar = page.getByTestId("action-bar");
    await expect(bar).toHaveAttribute("data-floating", "true");
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(bar).toHaveAttribute("data-floating", "false");
    await page.waitForTimeout(450);
    expect(await bar.evaluate((el) => getComputedStyle(el).boxShadow)).toMatch(/^(none|rgba\(0, 0, 0, 0\) 0px 0px 0px 0px)$/);
  });

  test("abrir os exemplos mostra o catálogo por etapa", async ({ page }) => {
    await page.goto("/");
    await page.locator("details.disclosure > summary").click();
    await expect(page.getByText("Matemática").first()).toBeVisible();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`acessibilidade (axe) nas telas principais, tema ${theme}`, async ({ page }) => {
      await setTheme(page, theme);
      for (const path of ["/", "/criar", "/importar", "/dados", "/versoes"]) {
        await page.goto(path);
        await page.locator("h1").first().waitFor();
        await expectNoA11yViolations(page);
      }
    });
  }

  test("sem rolagem horizontal em 360 px", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await ctx.newPage();
    for (const path of ["/", "/criar", "/importar", "/dados", "/versoes"]) {
      await page.goto(path);
      await page.locator("h1").first().waitFor();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
    }
    await ctx.close();
  });
});
