import type { ReactNode } from "react";

import type { Translator } from "../../i18n/translator.ts";

import l from "./legal.module.css";

/** The body of the Privacy Policy, the Terms of Service or the Credits, under the site's own top bar. */
export function LegalText({
  t,
  updated,
  children,
}: {
  t: Translator;
  /** When the text last changed, as it reads ("2 December 2026"); none on the Credits, which are generated. */
  updated?: string;
  children: ReactNode;
}) {
  return (
    <main className={l.legalText}>
      {updated && (
        <p className={l.legalUpdated}>
          {t("legal.lastUpdated", { date: updated })}
        </p>
      )}
      {children}
    </main>
  );
}
