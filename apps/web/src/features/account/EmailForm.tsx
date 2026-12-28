"use client";

import {
  type EmailMode,
  isProblem,
} from "@fluency-arcade/core/features/account/emailPanel";
import { useTranslations } from "next-intl";
import type { ComponentProps, RefObject } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import type { EmailFormState } from "./useEmailForm";

import a from "./account.module.css";

/** The form's main button in each state. */
const SUBMIT = {
  signIn: "signIn",
  signUp: "createAccount",
  forgot: "sendLink",
  reset: "save",
} as const satisfies Record<EmailMode, string>;

/** The main button, busy while its request is out. */
function Submit({ mode }: { mode: EmailMode }) {
  const t = useTranslations();
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      variant="primary"
      className={a.emailSubmit}
      disabled={pending}
      aria-busy={pending || undefined}
    >
      {t(`account.email.${SUBMIT[mode]}`)}
    </Button>
  );
}

/** One labelled field of the form. */
function Field({
  label,
  ...props
}: { label: string } & ComponentProps<"input">) {
  return (
    <label className={a.field}>
      <span className={a.fieldLabel}>{label}</span>
      <span data-focus-field>
        <input className={a.fieldInput} required {...props} />
      </span>
    </label>
  );
}

/** A link to another state of the panel: it submits the form with that state, unchecked. */
function ModeLink({ to, label }: { to: EmailMode; label: string }) {
  return (
    <Button
      type="submit"
      name="switchTo"
      value={to}
      formNoValidate
      className={a.emailLink}
    >
      {label}
    </Button>
  );
}

/**
 * The sign-in panel's EMAIL and PASSWORD form in its current state, the
 * line its last request left, and the links between the states.
 */
export function EmailForm({
  state,
  submit,
  firstField,
}: {
  state: EmailFormState;
  submit: (form: FormData) => void;
  /** The first field, which the panel focuses when it shows no providers. */
  firstField: RefObject<HTMLInputElement | null>;
}) {
  const t = useTranslations();
  const { panel, email, password } = state;
  const { mode, notice } = panel;

  return (
    <form className={a.emailForm} action={submit}>
      {mode !== "reset" && (
        <Field
          ref={firstField}
          label={t("account.email.email")}
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={email}
        />
      )}
      {mode !== "forgot" && (
        <Field
          ref={mode === "reset" ? firstField : undefined}
          label={t(
            mode === "reset"
              ? "account.email.newPassword"
              : "account.email.password",
          )}
          name="password"
          type="password"
          autoComplete={mode === "signIn" ? "current-password" : "new-password"}
          defaultValue={password}
        />
      )}
      {notice && (
        <p
          className={isProblem(notice) ? a.error : a.notice}
          role={isProblem(notice) ? "alert" : "status"}
        >
          {t(`account.email.notices.${notice}`)}
        </p>
      )}
      <Submit mode={mode} />
      <div className={a.emailLinks}>
        {mode === "signIn" ? (
          <>
            <ModeLink to="signUp" label={t("account.email.createAccount")} />
            <ModeLink to="forgot" label={t("account.email.forgot")} />
          </>
        ) : (
          <ModeLink to="signIn" label={t("account.email.signIn")} />
        )}
      </div>
    </form>
  );
}
