"use client";

import { ThemeProvider as NextThemes } from "next-themes";
import type { ReactNode } from "react";
import { brand } from "@/config";

/**
 * Dois temas apenas, escuro (padrão, desde a 0.7.0) e claro. `enableSystem` fica
 * desligado de propósito: a prova deve parecer sempre uma folha de papel, em vez de
 * mudar sozinha com o tema do aparelho. Quem nunca abriu o app começa no escuro; a
 * escolha de quem muda fica salva no navegador e vale dali em diante.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemes
      attribute="data-theme"
      defaultTheme="dark"
      enableSystem={false}
      themes={["light", "dark"]}
      storageKey={`${brand.storagePrefix}.theme`}
      disableTransitionOnChange
    >
      {children}
    </NextThemes>
  );
}
