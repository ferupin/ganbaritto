"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Barra de ações centralizada. Em telas largas ela "gruda" na base da janela
 * enquanto o lugar dela no fluxo ainda está abaixo da tela (flutuando, com
 * sombra suave). No instante em que o lugar natural entra na tela, ela se
 * encaixa no fluxo e a sombra some, para se misturar com o que está em volta.
 *
 * Como detectar: um marcador de 1 px logo DEPOIS da barra. Se ele estiver abaixo
 * da borda inferior da janela (menos 8 px de folga), a barra flutua.
 */
export function ActionBar({ children, className = "" }: { children: ReactNode; className?: string }) {
  const marker = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);

  useEffect(() => {
    const el = marker.current;
    if (!el) return;
    // Escuta rolagem e redimensionamento (leve: no máximo uma leitura por quadro).
    // Um IntersectionObserver não serve aqui: numa rolagem em salto (fim da página),
    // o marcador passa de "abaixo" para "acima" sem nunca ficar visível e nenhum aviso chega.
    let raf = 0;
    const update = () => {
      raf = 0;
      setFloating(el.getBoundingClientRect().top >= window.innerHeight - 8);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div className={`action-bar ${className}`} data-floating={floating} data-testid="action-bar">
        {children}
      </div>
      <div ref={marker} aria-hidden="true" className="h-px" />
    </>
  );
}
