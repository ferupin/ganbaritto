import { expect, test } from "@playwright/test";
import { answerAndFinish, catalog, findOverflowCulprits, expectNoA11yViolations, questionsOf, setTheme } from "./helpers";

const mat = catalog("matematica-8ano.json");
const qs = questionsOf(mat);
const url = `/prova?id=${mat.id}`;

test.describe("Prova com fórmulas, revisão e topo", () => {
  test("fórmulas viram KaTeX, sem cifrões crus, e preço continua texto", async ({ page }) => {
    await page.goto(url);
    await expect(page.locator(".katex").first()).toBeVisible();
    expect(await page.locator(".katex").count()).toBeGreaterThanOrEqual(5);
    const text = await page.locator("article").innerText();
    expect(text.replace(/R\$/g, "")).not.toContain("$");
    expect(text).toContain("R$ 80,00");
    // as fontes do KaTeX carregam sob demanda: espera terminarem antes de conferir
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.evaluate(() => document.fonts.check("16px KaTeX_Main"))).toBe(true);
    await expectNoA11yViolations(page);
  });

  test("retomada: recarregar mantém as respostas", async ({ page }) => {
    await page.goto(url);
    const q = qs[0];
    await page.locator(`input[name="${q.id}"][value="${q.answer}"]`).check({ force: true });
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.locator(`input[name="${q.id}"][value="${q.answer}"]`)).toBeChecked();
  });

  test("revisão: avança pelas erradas em ordem, destaca, dá a volta e o destaque some", async ({ page }) => {
    await page.goto(url);
    await answerAndFinish(page, qs, [0, 2, 5, 8]);
    const nav = page.locator(".review-nav");
    await expect(nav).toContainText("Revisar 4 questões");
    await nav.getByRole("button", { name: /Revisar/ }).click();
    const flash = page.locator('.question[data-flash="on"]');
    await expect(flash).toHaveAttribute("data-qid", qs[0].id);
    await expect(nav).toContainText("1 de 4");
    await nav.getByRole("button", { name: "Próxima" }).click();
    await expect(flash).toHaveAttribute("data-qid", qs[2].id);
    await nav.getByRole("button", { name: "Anterior" }).click();
    await nav.getByRole("button", { name: "Anterior" }).click();
    await expect(flash).toHaveAttribute("data-qid", qs[8].id); // circular
    await expect(nav).toContainText("4 de 4");
    await expect(page.locator('.question[data-flash="on"]')).toHaveCount(0, { timeout: 5000 });
  });

  test("o destaque se dissolve aos poucos (fade-out), não some de repente", async ({ page }) => {
    await page.goto(url);
    await answerAndFinish(page, qs, [0]);
    await page.locator(".review-nav").getByRole("button", { name: /Revisar/ }).click();
    const bg = () => page.locator(`[data-qid="${qs[0].id}"]`).evaluate((e) => getComputedStyle(e).backgroundColor);
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      seen.add(await bg());
      await page.waitForTimeout(1000);
    }
    expect(seen.size).toBe(3);
  });

  test("botão de topo aparece ao rolar e leva ao cabeçalho", async ({ page }) => {
    // Movimento reduzido: o botão rola direto (sem animação), então o teste não depende
    // da velocidade da máquina nem de quantos testes rodam juntos.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(url);
    const top = page.locator(".scroll-top");
    await expect(top).toHaveAttribute("data-show", "false");
    // repete a rolagem até o botão aparecer: em máquina lenta (CI) a página pode ainda estar montando
    await expect
      .poll(async () => {
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        return top.getAttribute("data-show");
      })
      .toBe("true");
    await top.click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(5);
    await expect(top).toHaveAttribute("data-show", "false");
  });

  test("em 360 px, revisão e topo não se sobrepõem", async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const page = await ctx.newPage();
    await page.goto(url);
    await answerAndFinish(page, qs, [0, 3]);
    await page.locator(".review-nav").getByRole("button", { name: /Revisar/ }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    const n = (await page.locator(".review-nav").boundingBox())!;
    const t = (await page.locator(".scroll-top").boundingBox())!;
    expect(n.x + n.width).toBeLessThanOrEqual(t.x + 1);
    // se falhar, a mensagem lista, do mais largo para o mais estreito, o que chega perto da borda
    // (ignora o miolo escondido do KaTeX e os desenhos SVG, que já são cortados)
    // o aviso ao lado de "Refazer só as que errei" quebra de linha em vez de ser espremido (e vazar)
    const hint = await page.getByTestId("redo-hint").boundingBox();
    if (hint) expect(hint.width).toBeGreaterThan(150);
    const overflow = await page.evaluate(() => {
      const W = innerWidth;
      const near: { s: string; r: number }[] = [];
      document.querySelectorAll("body *").forEach((el) => {
        if (el.closest(".katex-mathml, svg, .review-nav, .scroll-top")) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.right >= W - 0.6) {
          const cls = (el.getAttribute("class") ?? "").slice(0, 45);
          near.push({ s: `${el.tagName.toLowerCase()}.${cls} L=${r.left.toFixed(2)} R=${r.right.toFixed(2)} pos=${getComputedStyle(el).position}`, r: r.right });
        }
      });
      near.sort((a, b) => b.r - a.r);
      const de = document.documentElement;
      return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, innerWidth: W, near: near.slice(0, 12).map((n) => n.s) };
    });
    const culprits = overflow.scrollWidth > overflow.innerWidth ? await findOverflowCulprits(page) : null;
    expect(overflow.scrollWidth, JSON.stringify({ ...overflow, culprits })).toBeLessThanOrEqual(overflow.innerWidth);
    await ctx.close();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`botão de topo (${theme}): fora da folha, colado nela e com cor que contrasta com a mesa`, async ({ browser }) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      await setTheme(page, theme);
      await page.goto(url);
      const top = page.locator(".scroll-top");
      // repete a rolagem até o botão aparecer (a página pode ainda estar montando)
      await expect
        .poll(async () => {
          await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          return top.getAttribute("data-show");
        })
        .toBe("true");
      await page.waitForTimeout(300);
      const sheet = (await page.locator("article.sheet").boundingBox())!;
      const btn = (await top.boundingBox())!;
      // fora da folha (à direita dela) e perto: de 4 a 40 px de distância
      expect(btn.x).toBeGreaterThanOrEqual(sheet.x + sheet.width + 4);
      expect(btn.x - (sheet.x + sheet.width)).toBeLessThan(40);
      // contraste do botão contra a mesa (razão WCAG), para ser notado sem gritar
      const ratio = await page.evaluate(() => {
        const lin = (c: number) => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        const L = (css: string) => {
          const [r, g, b] = (css.match(/\d+(\.\d+)?/g) ?? ["0", "0", "0"]).slice(0, 3).map(Number);
          return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        };
        const a = L(getComputedStyle(document.querySelector(".scroll-top")!).backgroundColor);
        const b = L(getComputedStyle(document.body).backgroundColor);
        const [hi, lo] = a > b ? [a, b] : [b, a];
        return (hi + 0.05) / (lo + 0.05);
      });
      expect(ratio, "contraste do botão contra a mesa").toBeGreaterThan(2);
      await ctx.close();
    });
  }
});
