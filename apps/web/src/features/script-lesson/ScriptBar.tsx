"use client";

import type { AskedScript } from "@fluency-arcade/core/features/level-check/levelCheck";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { buttonClass } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { EscapeBack } from "../../components/EscapeBack";
import type { ScriptLeave } from "./scriptLeave";

import n from "../../components/nav.module.css";
import l from "../level-check/level.module.css";
import s from "./script.module.css";

/**
 * The script lesson's top bar, in the level check's style: BACK, the LEARN
 * … strip, GROUP n OF m (n/m on a phone, as wide as its last value; TONES
 * while the tones are taught, `group` null, #1045) and SKIP, which leaves as
 * BACK does. `group` is 0-based.
 */
export function ScriptBar({
  script,
  group,
  of,
  leave,
}: {
  script: AskedScript;
  group: number | null;
  of: number;
  leave: ScriptLeave;
}) {
  const t = useTranslations();

  return (
    <header className={`${n.bar} ${l.bar} ${s.bar}`}>
      <div className={n.barLead}>
        <EscapeBack href={leave} />
        <Link href={leave} className={n.back} aria-label={t("nav.backAria")}>
          &lt;<span className={n.backLabel}> {t("nav.back")}</span>
        </Link>
      </div>
      <h1 className={`${n.areaTitle} ${l.strip} ${s.title}`}>
        {t(`script.${script}.title`)}
      </h1>
      <div className={n.barCorner}>
        <span className={l.stepText}>
          {group == null
            ? t("script.tones")
            : (["group", "groupShort"] as const).map((key) => (
                <span key={key} className={key === "group" ? l.wide : l.narrow}>
                  <span className={s.counter}>
                    <span>{t(`script.${key}`, { n: group + 1, of })}</span>
                    <span className={s.widest} aria-hidden="true">
                      {t(`script.${key}`, { n: of, of })}
                    </span>
                  </span>
                </span>
              ))}
        </span>
        <Link
          href={leave}
          className={buttonClass(`${l.skip} ${s.link}`, "outlined")}
        >
          {t("script.skip")}
        </Link>
      </div>
    </header>
  );
}
