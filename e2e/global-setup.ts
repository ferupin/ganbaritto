import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * Antes de qualquer teste, confere se a pasta out/ (o build) é mais nova que o código.
 * Os testes de ponta a ponta olham o site JÁ CONSTRUÍDO; se você mudou o código (ou
 * baixou um zip/pull novo) e esqueceu o build, eles testariam a versão velha e
 * falhariam de forma confusa. Aqui paramos com uma mensagem clara.
 */
function newestMtime(dir: string): number {
  let newest = 0;
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name);
    const m = name.isDirectory() ? newestMtime(p) : statSync(p).mtimeMs;
    if (m > newest) newest = m;
  }
  return newest;
}

export default function globalSetup() {
  if (process.env.SKIP_BUILD_CHECK) return;
  const marker = join("out", "index.html");
  if (!existsSync(marker)) {
    throw new Error("Não encontrei a pasta out/. Rode `npm run build` antes de `npm run e2e`.");
  }
  const built = statSync(marker).mtimeMs;
  const source = Math.max(newestMtime("src"), newestMtime("public"), statSync("package.json").mtimeMs);
  if (source > built + 1000) {
    throw new Error(
      "O build (pasta out/) está mais velho que o código. Rode `npm run build` e depois `npm run e2e`.\n" +
        "(Se você tem certeza de que está certo, defina SKIP_BUILD_CHECK=1.)",
    );
  }
}
