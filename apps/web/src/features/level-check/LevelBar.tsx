"use client";

import {
  type LevelCheckState,
  stepCount,
  stepNumber,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import Link from "next/link";
import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { EscapeBack } from "../../components/EscapeBack";
import type { LevelPlace } from "./LevelCheck";

import n from "../../components/nav.module.css";
import l from "./level.module.css";

/**
 * The level check's top bar (board Lv59Kit): BACK on a retake only, the
 * FIND YOUR LEVEL strip, the step (one more when `scriptAsked`, and one more
 * where `topicsFollow`, #1339), and SKIP on a first visit until the result.
 * DONE shows on a result with no TOPICS YOU KNOW? after it.
 */
export function LevelBar({
  step,
  scriptAsked,
  topicsFollow,
  place,
  onSkip,
}: {
  step: LevelCheckState["step"];
  /** Whether the check opens on CAN YOU READ …?, which counts one more step. */
  scriptAsked: boolean;
  /** Whether TOPICS YOU KNOW? comes after the result, as the check's last step. */
  topicsFollow: boolean;
  place: LevelPlace;
  onSkip: () => void;
}) {
  const t = useTranslations();

  const number = stepNumber(step, scriptAsked, topicsFollow);
  const of = stepCount(scriptAsked, topicsFollow);
  const ended = step === "result" || step === "topics";

  return (
    <header className={`${n.bar} ${l.bar}`}>
      <div className={n.barLead}>
        {place === "retake" && (
          <>
            <EscapeBack href="/arcade" />
            <Link
              href="/arcade"
              className={n.back}
              aria-label={t("nav.backAria")}
            >
              &lt;<span className={n.backLabel}> {t("nav.back")}</span>
            </Link>
          </>
        )}
      </div>
      <h1 className={`${n.areaTitle} ${l.strip}`}>{t("levelCheck.title")}</h1>
      <div className={n.barCorner}>
        <span className={l.stepText}>
          {number === null ? (
            <span className={l.wide}>{t("levelCheck.done")}</span>
          ) : (
            <>
              <span className={l.wide}>
                {t("levelCheck.step", { n: number, of })}
              </span>
              <span className={l.narrow}>
                {t("levelCheck.stepShort", { n: number, of })}
              </span>
            </>
          )}
        </span>
        {place === "first" && !ended && (
          <Button variant="outlined" className={l.skip} onClick={onSkip}>
            {t("levelCheck.skip")}
          </Button>
        )}
      </div>
    </header>
  );
}
