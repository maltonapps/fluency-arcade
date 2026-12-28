import { DEFAULT_PACK_ID } from "@fluency-arcade/core/config/game";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import type { ReactNode } from "react";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { LegalText } from "@fluency-arcade/web-ui/features/legal/LegalText.tsx";
import type { Translator } from "@fluency-arcade/web-ui/i18n/translator.ts";

import type { LegalPage } from "./legalPage";

import s from "../../components/screen.module.css";

/**
 * A legal page under its top bar: BACK to the home page and the page's title.
 * No sound button: the page plays nothing. Outside a pack, so its prose is in
 * the default pack's word font.
 */
export function LegalScreen({
  t,
  page,
  updated,
  children,
}: {
  t: Translator;
  page: LegalPage;
  /** When the text last changed, as it reads; none on the Credits. */
  updated?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`${s.page} ${s.menuScale}`}
      style={packVars(getPackShell(DEFAULT_PACK_ID))}
    >
      <div className={s.screen}>
        <header className={s.bar}>
          <div className={s.barLead}>
            <a href="/" className={s.back} aria-label={t("nav.backAria")}>
              &lt;<span className={s.backLabel}> {t("nav.back")}</span>
            </a>
          </div>
          <h1 className={`${s.areaTitle} ${s.areaLegal}`}>
            {t(`legal.${page}Title`).toUpperCase()}
          </h1>
        </header>
        <LegalText t={t} updated={updated}>
          {children}
        </LegalText>
      </div>
    </div>
  );
}
