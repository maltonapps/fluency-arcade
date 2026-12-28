import * as Sentry from "@sentry/react-native";
import type { ComponentType } from "react";

import { feedbackIntegration } from "@/features/feedback/feedbackIntegration";
import { breadcrumbWithoutQuery } from "@/lib/breadcrumbWithoutQuery";
import { envText } from "@/lib/envText";

/**
 * Starts crash and error reports, with the web's privacy (ADR 0020,
 * `apps/web/src/config/sentry.ts`): with no EXPO_PUBLIC_SENTRY_DSN (a
 * development build) Sentry is off and sends nothing. No tracing, replay or
 * logs; feedback from the account menu's SEND FEEDBACK. Of the player, only
 * the account id (`reportAccount`): no default PII, so no IP address, and no
 * typed answer, and requests' breadcrumbs keep no query string. Request
 * bodies and stack frame variables have no switch: this SDK never collects
 * them.
 */
export function startCrashReports() {
  Sentry.init({
    dsn: envText(process.env.EXPO_PUBLIC_SENTRY_DSN, ""),
    // eslint-disable-next-line @typescript-eslint/no-deprecated -- core deprecates it for `dataCollection`, which the React Native SDK's options leave out: this is still its switch.
    sendDefaultPii: false,
    beforeBreadcrumb: breadcrumbWithoutQuery,
    integrations: [feedbackIntegration],
  });
}

/** Whose reports these are: the account's id and nothing else about the player; null once signed out. */
export function reportAccount(id: string | undefined) {
  Sentry.setUser(id ? { id } : null);
}

/**
 * Sentry's wrap, as its Expo guide has it: a report lists the taps before
 * it, named by the tapped element and never by its text, so a tapped answer
 * is never sent.
 */
export const withCrashReports = (Root: ComponentType) =>
  Sentry.wrap(Root, {
    touchEventBoundaryProps: { extractTextFromChildren: false },
  });
