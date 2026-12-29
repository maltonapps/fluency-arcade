/**
 * The email part of the sign-in panel (web) and sign-in screen (mobile):
 * which state it is in and the one line it shows after a request.
 */

/** SIGN IN, CREATE ACCOUNT, FORGOT PASSWORD? and CHOOSE A NEW PASSWORD (web only, from the reset link). */
const EMAIL_MODES = ["signIn", "signUp", "forgot", "reset"] as const;

export type EmailMode = (typeof EMAIL_MODES)[number];

/** Whether a value, such as a form field the browser sent, names one of the panel's states. */
export function isEmailMode(value: unknown): value is EmailMode {
  return (EMAIL_MODES as readonly unknown[]).includes(value);
}

/** The two states that share the password field's meaning: the password of this email's account. */
const WITH_PASSWORD: readonly EmailMode[] = ["signIn", "signUp"];

/**
 * The password the form keeps when a link switches its state (#1339): what
 * was typed, between SIGN IN and CREATE ACCOUNT, and nothing on any other
 * switch. It stays in the open form's own state, never stored.
 */
export const keptPassword = (
  from: EmailMode,
  to: EmailMode,
  typed: string,
): string =>
  WITH_PASSWORD.includes(from) && WITH_PASSWORD.includes(to) ? typed : "";

/** The line under the email form; each is a key of `account.email.notices`. */
export type EmailNotice =
  | "checkEmail"
  | "linkSent"
  | "passwordSaved"
  | "wrong"
  | "confirmFirst"
  | "tooShort"
  | "tooLong"
  | "badEmail"
  | "noPassword"
  | "linkExpired"
  | "failed";

export type EmailPanel = { mode: EmailMode; notice: EmailNotice | null };

/**
 * The name a new email account is given, so the username made from it (as
 * for every account) never shows part of the email. The player changes the
 * username on the account page.
 */
export const EMAIL_ACCOUNT_NAME = "Player";

/**
 * Where FORGOT PASSWORD?'s link sends the browser back to, on the website
 * (from the mobile app too): the hub, which opens the sign-in panel. Better
 * Auth adds `token`, or `error` when the link has run out.
 */
export const RESET_PATH = "/?reset=1";

/** The confirm link signs in on the website and lands here: the hub. */
export const CONFIRMED_PATH = "/";

/** Better Auth's error codes the panel words itself; any other is `failed`. */
const NOTICE_OF_CODE: Partial<Record<string, EmailNotice>> = {
  INVALID_EMAIL_OR_PASSWORD: "wrong",
  // Better Auth sends the confirm link again with this answer.
  EMAIL_NOT_VERIFIED: "confirmFirst",
  PASSWORD_TOO_SHORT: "tooShort",
  PASSWORD_TOO_LONG: "tooLong",
  INVALID_EMAIL: "badEmail",
};

/**
 * What the server takes as an email: Better Auth checks it with zod's
 * `z.email()`, and this is its pattern, copied as zod stays out of the
 * browser and the app (`packs/types.ts`). The unit test holds the two
 * together.
 */
const EMAIL =
  /^(?:[A-Za-z0-9_'+-]+\.)*[A-Za-z0-9_'+-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9-]*\.)+[A-Za-z]{2,}$/;

/**
 * What stops the form in `mode` before it is sent, or null: an empty or
 * malformed email, then an empty password where the form has one (#1397).
 * The server's own answer to these has no code the panel words.
 */
export function emailFormProblem(
  mode: EmailMode,
  email: string,
  password: string,
): EmailNotice | null {
  if (!EMAIL.test(email.trim())) {
    return "badEmail";
  }

  return mode !== "forgot" && password === "" ? "noPassword" : null;
}

/** Where a request that worked leaves the panel. */
const DONE: Record<EmailMode, EmailPanel> = {
  signIn: { mode: "signIn", notice: null },
  // Better Auth answers an email that already has an account the same way,
  // so nobody can test which emails have one (its owner gets an email).
  signUp: { mode: "signUp", notice: "checkEmail" },
  // Also for an email with no account: the line gives no hint either way.
  forgot: { mode: "forgot", notice: "linkSent" },
  // Better Auth's reset makes no session: the player signs in with it.
  reset: { mode: "signIn", notice: "passwordSaved" },
};

/**
 * What the panel shows after a request in `mode`: `code` is null when it
 * worked, else Better Auth's error code (undefined when the server wasn't
 * reached).
 */
export function afterEmailRequest(
  mode: EmailMode,
  code: string | null | undefined,
): EmailPanel {
  if (code === null) {
    return DONE[mode];
  }

  if (code === "INVALID_TOKEN") {
    return { mode: "forgot", notice: "linkExpired" };
  }

  return {
    mode,
    notice: (code === undefined ? undefined : NOTICE_OF_CODE[code]) ?? "failed",
  };
}

/** What Better Auth's `verify-email` answers a confirm link with that no longer works: past its time, damaged, or its account gone. */
const DEAD_LINK_CODES: readonly (string | null)[] = [
  "TOKEN_EXPIRED",
  "INVALID_TOKEN",
  "USER_NOT_FOUND",
];

/**
 * The panel for the `error` a confirm link brought the browser back with:
 * SIGN IN, which sends a new link. Null for any other, a provider's.
 */
export const afterConfirmLink = (code: string | null): EmailPanel | null =>
  DEAD_LINK_CODES.includes(code)
    ? { mode: "signIn", notice: "linkExpired" }
    : null;

const GOOD_NEWS: readonly EmailNotice[] = [
  "checkEmail",
  "linkSent",
  "passwordSaved",
];

/** Whether the line is a problem (shown as an alert) rather than good news. */
export function isProblem(notice: EmailNotice): boolean {
  return !GOOD_NEWS.includes(notice);
}
