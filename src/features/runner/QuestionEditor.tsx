"use client";

import { CircleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { DISPLAY_LETTERS } from "@/core/shuffle";
import type { CheckResult } from "@/core/edits";
import type { McQuestion, OpenQuestion, Question } from "@/core/schema";
import { Field } from "@/components/ui/Field";
import { t } from "@/i18n";

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
const opt = (s: string) => (s.trim() ? s : undefined);
const joinLines = (a: readonly string[] | undefined) => (a ?? []).join("\n");

/**
 * Editor de uma questão num modal. Mexe em texto, alternativas, resposta certa, explicação,
 * assunto e critérios; o id, o tipo e a tabela ficam como estão. O que for salvo passa pelas
 * mesmas regras de um banco importado.
 */
export function QuestionEditor({
  question,
  number,
  onSave,
  onClose,
}: {
  question: Question | null;
  number: number;
  onSave: (next: Question) => CheckResult;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (question && !d.open) {
      d.showModal();
      document.documentElement.setAttribute("data-modal-open", "");
    }
    if (!question && d.open) {
      d.close();
      document.documentElement.removeAttribute("data-modal-open");
    }
  }, [question]);

  function close() {
    ref.current?.close();
    document.documentElement.removeAttribute("data-modal-open");
    onClose();
  }

  return (
    <dialog
      ref={ref}
      className="modal modal-wide"
      aria-labelledby="edit-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      {question && <EditorForm key={question.id} q={question} number={number} onSave={onSave} onClose={close} />}
    </dialog>
  );
}

function EditorForm({
  q,
  number,
  onSave,
  onClose,
}: {
  q: Question;
  number: number;
  onSave: (next: Question) => CheckResult;
  onClose: () => void;
}) {
  const mc = q.type === "multiple_choice" ? (q as McQuestion) : null;
  const open = q.type === "open" ? (q as OpenQuestion) : null;

  const [title, setTitle] = useState(q.title ?? "");
  const [topic, setTopic] = useState(q.topic ?? "");
  const [context, setContext] = useState(q.context ?? "");
  const [prompt, setPrompt] = useState(q.prompt);
  const [statements, setStatements] = useState(joinLines(mc?.statements));
  const [options, setOptions] = useState((mc?.options ?? []).map((o) => o.text));
  const [answer, setAnswer] = useState(mc?.answer ?? "");
  const [explanation, setExplanation] = useState(mc?.explanation ?? "");
  const [expected, setExpected] = useState(open?.expectedAnswer ?? "");
  const [concepts, setConcepts] = useState(joinLines(open?.keyConcepts));
  const [criteria, setCriteria] = useState(joinLines(open?.criteria));
  const [errors, setErrors] = useState<string[]>([]);
  const [touched, setTouched] = useState(false);

  function build(): Question {
    const common = { title: opt(title), topic: opt(topic), context: opt(context), prompt };
    if (mc) {
      const st = lines(statements);
      return {
        ...mc,
        ...common,
        statements: st.length ? st : undefined,
        options: mc.options.map((o, i) => ({ ...o, text: options[i] ?? o.text })),
        answer,
        explanation,
      };
    }
    return { ...open!, ...common, expectedAnswer: expected, keyConcepts: lines(concepts), criteria: lines(criteria) };
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = onSave(build());
    if (r.ok) onClose();
    else {
      setErrors(r.errors);
      setTouched(true);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 p-5 sm:p-6" data-testid="edit-form" onChange={() => touched && setErrors([])}>
      <div>
        <h2 id="edit-title" className="text-xl font-bold">
          {t("edit.title", { n: number })}
        </h2>
        <p className="mt-1 text-sm text-muted">{t("edit.lead")}</p>
      </div>

      <Field label={t("edit.prompt")} required>
        {(p) => <textarea {...p} className="input min-h-24" value={prompt} onChange={(e) => setPrompt(e.target.value)} />}
      </Field>
      <Field label={t("edit.context")} hint={t("edit.optional")}>
        {(p) => <textarea {...p} className="input min-h-16" value={context} onChange={(e) => setContext(e.target.value)} />}
      </Field>

      {mc && (
        <>
          <Field label={t("edit.statements")} hint={t("edit.statementsHint")}>
            {(p) => <textarea {...p} className="input min-h-20" value={statements} onChange={(e) => setStatements(e.target.value)} />}
          </Field>
          <fieldset className="grid min-w-0 gap-2.5 rounded-xl border border-line p-3">
            <legend className="px-1 text-sm font-bold">{t("edit.optionsLegend")}</legend>
            {mc.options.map((o, i) => {
              const letter = DISPLAY_LETTERS[i] ?? o.id.toUpperCase();
              return (
                <div key={o.id} className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="edit-answer"
                    className="mt-3 size-[22px] flex-none accent-accent"
                    value={o.id}
                    checked={answer === o.id}
                    onChange={() => setAnswer(o.id)}
                    aria-label={t("edit.optionCorrect", { letter })}
                  />
                  <span className="mt-2.5 w-5 flex-none font-extrabold" aria-hidden="true">
                    {letter}
                  </span>
                  <textarea
                    className="input min-h-12 flex-1"
                    aria-label={t("edit.optionLabel", { letter })}
                    value={options[i] ?? ""}
                    onChange={(e) => setOptions((cur) => cur.map((x, j) => (j === i ? e.target.value : x)))}
                  />
                </div>
              );
            })}
            <p className="text-[13px] text-muted">{t("edit.answerNote")}</p>
          </fieldset>
          <Field label={t("edit.explanation")} required>
            {(p) => <textarea {...p} className="input min-h-20" value={explanation} onChange={(e) => setExplanation(e.target.value)} />}
          </Field>
        </>
      )}

      {open && (
        <>
          <Field label={t("edit.expected")} required>
            {(p) => <textarea {...p} className="input min-h-24" value={expected} onChange={(e) => setExpected(e.target.value)} />}
          </Field>
          <Field label={t("edit.keyConcepts")} hint={t("edit.perLine")}>
            {(p) => <textarea {...p} className="input min-h-16" value={concepts} onChange={(e) => setConcepts(e.target.value)} />}
          </Field>
          <Field label={t("edit.criteria")} hint={t("edit.perLine")} required>
            {(p) => <textarea {...p} className="input min-h-20" value={criteria} onChange={(e) => setCriteria(e.target.value)} />}
          </Field>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("edit.topic")} hint={t("edit.optional")}>
          {(p) => <input {...p} className="input" value={topic} maxLength={60} onChange={(e) => setTopic(e.target.value)} />}
        </Field>
        <Field label={t("edit.titleField")} hint={t("edit.optional")}>
          {(p) => <input {...p} className="input" value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
      </div>

      <p className="text-[13px] text-muted">{t("edit.latexHint")}</p>
      {q.table && <p className="text-[13px] text-muted">{t("edit.tableNote")}</p>}

      {errors.length > 0 && (
        <div role="alert" className="rounded-xl border-2 border-bad bg-paper-2 p-3 text-sm" data-testid="edit-errors">
          <p className="flex items-center gap-1.5 font-bold text-bad">
            <CircleAlert size={16} aria-hidden="true" />
            {t("edit.errorsTitle")}
          </p>
          <ul className="mt-1 list-disc pl-5">
            {errors.map((er, i) => (
              <li key={i}>{er}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2.5">
        <button type="button" className="btn" onClick={onClose}>
          {t("edit.cancel")}
        </button>
        <button type="submit" className="btn btn-primary" data-testid="edit-save">
          {t("edit.save")}
        </button>
      </div>
    </form>
  );
}
