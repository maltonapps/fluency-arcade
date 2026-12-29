import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import type { ReactNode } from "react";
import { useNavigation } from "react-router";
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

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

import s from "../../components/screen.module.css";

/** The most letters a title has beside `<` and the corner on a 320px phone, as today's (`AreaBar`); a longer one (a word's stats in some languages) has a row of its own under the bar. */
const BAR_TITLE_MAX = 17;

/**
 * A page with the account in its bar, as today's site frames it: BACK
 * (Escape too), the title, the sound button and the account, over
 * `children`, with the sign-in panel over it all. While a link that keeps the
 * document waits for its page, this one is held: dimmed, and said to load.
 */
export function AccountScreen({
  title,
  area = "stats",
  back,
  backAria,
  visitor,
  tool,
  reset = null,
  children,
}: {
  title: string;
  /** The frame and the title's colour: the Wordbook's and Progress', the gallery's (the same colour, in the wider frame), or the account's. */
  area?: "stats" | "gallery" | "account";
  /** Where BACK goes: a page of this site, or the game app. */
  back: string;
  /** BACK's name for a screen reader, when it says more than BACK. */
  backAria?: string;
  visitor: VisitorRead;
  /** Shown in the bar just before the corner. */
  tool?: ReactNode;
  /** The reset link's return, which opens the sign-in panel. */
  reset?: ResetReturn | null;
  children: ReactNode;
}) {
  const t = useTranslations();
  const { shell } = useFrame();
  const waiting = useNavigation().state !== "idle";
  const ownRow = graphemes(title).length > BAR_TITLE_MAX;

  useSessionWatch(visitor);
  useEscape(() => {
    window.location.assign(back);
  });

  return (
    <PortalRoot className={`${s.page} ${s.menuScale}`} style={packVars(shell)}>
      <SignIn guest={visitor === null} reset={reset}>
        <p className={u.srOnly} role="status">
          <span className={waiting ? s.waitingShown : s.waitingHidden}>
            {t("nav.loading")}
          </span>
        </p>
        <div
          className={`${s.screen} ${area === "stats" ? s.statsFrame : ""} ${waiting ? s.waiting : ""}`}
        >
          <header className={s.bar}>
            <div className={s.barLead}>
              <a
                href={back}
                className={s.back}
                aria-label={backAria ?? t("nav.backAria")}
              >
                &lt;<span className={s.backLabel}> {t("nav.back")}</span>
              </a>
            </div>
            <h1
              className={`${s.areaTitle} ${area === "account" ? s.areaLegal : s.areaStudy} ${ownRow ? s.titleOwnRow : ""}`}
            >
              {title}
            </h1>
            <div className={s.barEnd}>
              {tool}
              <Corner visitor={visitor} />
            </div>
          </header>
          {children}
        </div>
      </SignIn>
    </PortalRoot>
  );
}
