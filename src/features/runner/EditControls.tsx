"use client";

import { Pencil, RotateCcw, Undo2 } from "lucide-react";
import { t } from "@/i18n";
import { useQuestionEdits } from "./edits-context";

/** Rodapé de cada questão: botão de editar e, se foi alterada, o aviso e como desfazer. */
export function EditControls({ id }: { id: string }) {
  const api = useQuestionEdits();
  if (!api) return null;
  const edit = api.edits[id];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-2.5 print:hidden" data-testid="edit-controls">
      <button type="button" className="btn btn-sm btn-ghost" onClick={() => api.openEditor(id)} data-testid="edit-open">
        <Pencil size={15} aria-hidden="true" />
        {t("edit.button")}
      </button>
      {edit && (
        <>
          <span className="badge badge-warm" data-testid="edited-badge">
            {t("edit.badge")}
          </span>
          {edit.previous.length > 0 && (
            <button type="button" className="btn btn-sm" onClick={() => api.undo(id)} data-testid="edit-undo">
              <Undo2 size={15} aria-hidden="true" />
              {t("edit.undo")}
            </button>
          )}
          <button type="button" className="btn btn-sm" onClick={() => void api.restore(id)} data-testid="edit-restore">
            <RotateCcw size={15} aria-hidden="true" />
            {t("edit.restore")}
          </button>
        </>
      )}
    </div>
  );
}
