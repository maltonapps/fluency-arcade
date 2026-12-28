import type { PackShell } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslations } from "use-intl";

import { PersonIcon } from "@fluency-arcade/web-ui/components/icons/PersonIcon.tsx";
import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { PortalRoot } from "@fluency-arcade/web-ui/components/ui/PortalRoot.tsx";
import { SoundToggle } from "@fluency-arcade/web-ui/features/sound/SoundToggle.tsx";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { accountUrl, type GameApp } from "./gameApp";

import s from "../../components/screen.module.css";

/** Who the page is for: the player's name, null for a visitor who isn't signed in, "failed" when that couldn't be read. */
export type Visitor = { name: string } | null | "failed";

/** The corner's account: the player's initial and name, or SIGN IN. */
function AccountLink({
  visitor,
  app,
}: {
  visitor: { name: string } | null;
  app: GameApp;
}) {
  const t = useTranslations();

  if (!visitor) {
    return (
      <a
        href={accountUrl(app, "signIn")}
        className={buttonClass(s.signIn, "outlined")}
        aria-label={t("account.signInAria")}
      >
        <PersonIcon className={s.person} />
        <span className={s.signInText}>{t("account.signIn")}</span>
      </a>
    );
  }

  const { name } = visitor;

  return (
    <a
      href={accountUrl(app, "account")}
      className={buttonClass(s.chip, "outlined")}
      aria-label={t("account.accountAria", { name })}
    >
      <span className={s.initial} aria-hidden="true">
        {/* By code point, so an initial outside the Basic Multilingual Plane isn't cut in half. */}
        {Array.from(name.trim())[0]?.toUpperCase() ?? "?"}
      </span>
      <span className={s.chipName}>{name.toUpperCase()}</span>
    </a>
  );
}

/**
 * A page that needs an account, as today's site frames it: BACK (Escape too)
 * and the title, the sound button and the account, over `children`. The
 * account's menu comes with #1547, so SOUND stays in the bar on a phone.
 */
export function AccountScreen({
  title,
  back,
  pack,
  visitor,
  app,
  children,
}: {
  title: string;
  /** Where BACK goes, a path of this site. */
  back: string;
  pack: PackShell;
  visitor: Visitor;
  app: GameApp;
  children: ReactNode;
}) {
  const t = useTranslations();
  const navigate = useNavigate();

  useEscape(() => {
    void navigate(back);
  });

  return (
    <PortalRoot className={`${s.page} ${s.menuScale}`} style={packVars(pack)}>
      <div className={`${s.screen} ${s.statsFrame}`}>
        <header className={s.bar}>
          <div className={s.barLead}>
            <Link to={back} className={s.back} aria-label={t("nav.backAria")}>
              &lt;<span className={s.backLabel}> {t("nav.back")}</span>
            </Link>
          </div>
          <h1 className={`${s.areaTitle} ${s.areaStudy}`}>{title}</h1>
          <div className={s.barCorner}>
            <SoundToggle className={s.cornerSound} iconClass={s.soundIcon} />
            {visitor !== "failed" && (
              <>
                <span className={s.cornerDivider} aria-hidden="true" />
                <AccountLink visitor={visitor} app={app} />
              </>
            )}
          </div>
        </header>
        {children}
      </div>
    </PortalRoot>
  );
}
