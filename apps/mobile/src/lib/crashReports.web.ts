import type { ComponentType } from "react";

import { breadcrumbWithoutQuery } from "@/lib/breadcrumbWithoutQuery";
import { envText } from "@/lib/envText";

const DSN = envText(process.env.EXPO_PUBLIC_SENTRY_DSN, "");

/** Sentry once it is loaded: undefined until `startCrashReports`, and with no DSN. */
let loading: ReturnType<typeof load> | undefined;

async function load() {
  const Sentry = await import("@sentry/react-native");

  Sentry.init({
    dsn: DSN,
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- as on the phone (`crashReports.ts`).
    sendDefaultPii: false,
    beforeBreadcrumb: breadcrumbWithoutQuery,
  });

  return Sentry;
}

/**
 * Starts crash and error reports as on the phone (`crashReports.ts`), from a
 * file of its own that the browser reads beside the first screen, so START
 * doesn't wait for it. No feedback form: the website has it.
 */
export function startCrashReports() {
  if (DSN !== "") {
    loading = load();
  }
}

/** Whose reports these are: the account's id and nothing else about the player; null once signed out. */
export async function reportAccount(id: string | undefined) {
  try {
    const Sentry = await loading;

    Sentry?.setUser(id ? { id } : null);
  } catch {
    // Sentry's file didn't load: the game goes on without reports.
  }
}

/** A browser's clicks are listed by Sentry itself, by element and never by text. */
export const withCrashReports = (Root: ComponentType) => Root;
