import { DEFAULT_PACK_ID } from "@fluency-arcade/core/config/game";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { AreaBar } from "../hub/AreaBar";

import n from "../../components/nav.module.css";
import styles from "../duel/game.module.css";

/**
 * The Privacy Policy, the Terms of Service or the Credits under the shared
 * top bar (BACK to the hub, the page's title strip). Outside a pack: in the
 * default interface language, and reading neither the chosen pack nor the
 * account, so the whole page is static: the prose is in the default pack's
 * word font, and the top bar has the sound button and no account corner.
 */
export async function LegalScreen({
  screen,
  updated,
  children,
}: (
  | {
      screen: "privacy" | "terms";
      /** When the text last changed, as it reads ("2 December 2026"). */
      updated: string;
    }
  | {
      screen: "credits";
      /** None: the Credits are generated. */ updated?: never;
    }
) & { children: ReactNode }) {
  const t = await getTranslations();
  const pack = getPackShell(DEFAULT_PACK_ID);

  return (
    <div className={`${styles.page} ${n.menuScale}`} style={packVars(pack)}>
      <div className={n.screen}>
        <AreaBar screen={screen} account={null} />
        <main className={n.legalText}>
          {updated && (
            <p className={n.legalUpdated}>
              {t("legal.lastUpdated", { date: updated })}
            </p>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
