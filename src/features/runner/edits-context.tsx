"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import {
  applyEdits,
  checkEdit,
  originalOf,
  recordEdit,
  restoreOriginal,
  undoEdit,
  type CheckResult,
  type ExamEdits,
} from "@/core/edits";
import type { Exam, Question } from "@/core/schema";
import { t } from "@/i18n";
import { saveEdits, loadEdits } from "@/storage/edits";
import { useConfirm } from "@/components/ui/ConfirmProvider";
import { useToast } from "@/components/ui/ToastProvider";

export interface QuestionEditsApi {
  edits: ExamEdits;
  save: (next: Question) => CheckResult;
  undo: (id: string) => void;
  restore: (id: string) => Promise<void>;
  openEditor: (id: string) => void;
}

const Ctx = createContext<QuestionEditsApi | null>(null);
export const useQuestionEdits = () => useContext(Ctx);

/**
 * Guarda as alterações de questões do banco aberto (por cima do banco original, que nunca é
 * mexido) e entrega o banco já com elas. As alterações ficam no navegador, junto do banco.
 */
export function useBankEdits(base: Exam, onOpen: (id: string) => void) {
  const toast = useToast();
  const confirm = useConfirm();
  const [edits, setEdits] = useState<ExamEdits>(() => loadEdits(base.id));
  const exam = useMemo(() => applyEdits(base, edits), [base, edits]);

  const commit = useCallback(
    (next: ExamEdits): boolean => {
      if (!saveEdits(base.id, next)) return false;
      setEdits(next);
      return true;
    },
    [base.id],
  );

  const api = useMemo<QuestionEditsApi>(
    () => ({
      edits,
      save: (next) => {
        const c = checkEdit(base, edits, next);
        if (!c.ok) return c;
        const orig = originalOf(base, next.id);
        if (!orig) return { ok: false, errors: [t("edit.saveFailed")] };
        const out = recordEdit(edits, orig, c.question, new Date().toISOString());
        if (out === edits) return c; // nada mudou
        if (!commit(out)) return { ok: false, errors: [t("edit.saveFailed")] };
        toast("success", t("toast.edited"));
        return c;
      },
      undo: (id) => {
        if (commit(undoEdit(edits, id, new Date().toISOString()))) toast("info", t("toast.editUndone"));
        else toast("error", t("edit.saveFailed"));
      },
      restore: async (id) => {
        const ok = await confirm({
          title: t("edit.restoreTitle"),
          body: t("edit.restoreBody"),
          confirmLabel: t("edit.restoreConfirm"),
          danger: true,
        });
        if (!ok) return;
        if (commit(restoreOriginal(edits, id))) toast("info", t("toast.editRestored"));
        else toast("error", t("edit.saveFailed"));
      },
      openEditor: onOpen,
    }),
    [base, edits, commit, toast, confirm, onOpen],
  );

  return { exam, api };
}

export function EditsProvider({ api, children }: { api: QuestionEditsApi; children: ReactNode }) {
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
