"use client";

import { HardDriveDownload, Library, Sparkles, Upload, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { dataAttention, hasUserData, loadMeta, usedChars, type DataAttention } from "@/storage/backup";
import { t, type MessageKey } from "@/i18n";
import { Logo } from "@/brand/Logo";
import { ThemeToggle } from "../theme/ThemeToggle";

const LINKS: { href: string; key: MessageKey; Icon: LucideIcon; attn?: boolean }[] = [
  { href: "/", key: "nav.library", Icon: Library },
  { href: "/importar", key: "nav.import", Icon: Upload },
  { href: "/criar", key: "nav.create", Icon: Sparkles },
  { href: "/dados", key: "nav.data", Icon: HardDriveDownload, attn: true },
];

export function Header() {
  const pathname = usePathname();
  // O destaque de "Dados" só existe quando há motivo (espaço quase cheio ou backup pendente).
  const [attention, setAttention] = useState<DataAttention>(null);
  useEffect(() => {
    setAttention(dataAttention(loadMeta(), hasUserData(), usedChars()));
  }, [pathname]);
  return (
    <header className="mx-auto flex max-w-[920px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 print:hidden">
      <Logo />
      <nav aria-label={t("nav.label")} className="nav-tray ml-auto">
        {LINKS.map(({ href, key, Icon, attn: isData }) => {
          const attn = isData && attention !== null;
          const current = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-current={current ? "page" : undefined}
              className={`nav-link ${attn ? "nav-link-attn" : ""}`}
            >
              <Icon size={17} aria-hidden="true" className="hidden min-[420px]:block" />
              {t(key)}
              {attn && <span className="sr-only"> ({t(attention === "space" ? "nav.dataSpace" : "nav.dataBackup")})</span>}
            </Link>
          );
        })}
        <ThemeToggle />
      </nav>
    </header>
  );
}
