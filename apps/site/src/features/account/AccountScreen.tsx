import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";
import type { ResetReturn } from "@fluency-arcade/web-ui/features/account/resetReturn.ts";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import type { VisitorRead } from "./accountApi";
import { Corner } from "./Corner";
import { SignIn } from "./SignIn";
import { useFrame } from "./useFrame";
import { useSessionWatch } from "./useSessionWatch";

import s from "../../components/screen.module.css";

/**
 * A page with the account in its bar, as today's site frames it: BACK
 * (Escape too), the title, the sound button and the account, over
 * `children`, with the sign-in panel over it all.
 */
export function AccountScreen({
  title,
  area = "stats",
  back,
  visitor,
  reset = null,
  children,
}: {
  title: string;
  /** The Wordbook's and Progress' frame and colour, or the account's. */
  area?: "stats" | "account";
  /** Where BACK goes: a page of this site, or the game app. */
  back: string;
  visitor: VisitorRead;
  /** The reset link's return, which opens the sign-in panel. */
  reset?: ResetReturn | null;
  children: ReactNode;
}) {
  const t = useTranslations();
  const { shell } = useFrame();
  const stats = area === "stats";

  useSessionWatch(visitor);
  useEscape(() => {
    window.location.assign(back);
  });

  return (
    <PortalRoot className={`${s.page} ${s.menuScale}`} style={packVars(shell)}>
      <SignIn guest={visitor === null} reset={reset}>
        <div className={`${s.screen} ${stats ? s.statsFrame : ""}`}>
          <header className={s.bar}>
            <div className={s.barLead}>
              <a href={back} className={s.back} aria-label={t("nav.backAria")}>
                &lt;<span className={s.backLabel}> {t("nav.back")}</span>
              </a>
            </div>
            <h1
              className={`${s.areaTitle} ${stats ? s.areaStudy : s.areaLegal}`}
            >
              {title}
            </h1>
            <Corner visitor={visitor} />
          </header>
          {children}
        </div>
      </SignIn>
    </PortalRoot>
  );
}
