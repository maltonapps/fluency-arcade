"use client";

import {
  type Band,
  FIRST_WHERE,
  WHERE_ANSWERS,
  type WhereAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { ToggleGroup } from "@fluency-arcade/web-ui/components/ui/ToggleGroup.tsx";

import l from "./level.module.css";

const ANSWERS = Object.keys(WHERE_ANSWERS) as WhereAnswer[];

/**
 * WHERE ARE YOU? (board Lv59BDesk, first screen): four tiles in a 2 × 2
 * radio group, A FEW BASICS picked at first so a quick CONTINUE still
 * checks, then CONTINUE.
 */
export function WhereStep({
  pack,
  busy,
  onContinue,
}: {
  pack: PackShell;
  busy: boolean;
  onContinue: (band: Band | null) => void;
}) {
  const t = useTranslations();

  const [where, setWhere] = useState<WhereAnswer>(FIRST_WHERE);
  const language = pack.meta.target.name.toUpperCase();

  return (
    <>
      <h2 className={l.heading}>
        {t("levelCheck.whereHeading", { language })}
      </h2>
      <ToggleGroup
        label={t("levelCheck.whereLabel", { language: pack.meta.target.name })}
        options={ANSWERS}
        value={where}
        onValueChange={setWhere}
        className={l.whereTiles}
        optionClassName={() => l.whereTile}
        renderOption={(w, i) => (
          <>
            <span className={l.bars} aria-hidden="true">
              {ANSWERS.map((b, n) => (
                <span key={b} className={`${l.bar} ${n <= i ? l.barOn : ""}`} />
              ))}
            </span>
            <span className={l.whereName}>
              {t(`levelCheck.where.${w}.name`)}
            </span>
            <span className={l.whereLine}>
              {t(`levelCheck.where.${w}.line`)}
            </span>
          </>
        )}
      />
      <Button
        variant="primary"
        className={l.go}
        aria-disabled={busy}
        onClick={(e) => {
          // CAN YOU READ …?'s CONTINUE sits in this one's place: the second
          // click of a double-click there must not answer this step unseen.
          if (e.detail > 1) {
            return;
          }

          onContinue(WHERE_ANSWERS[where]);
        }}
      >
        {t("levelCheck.continue")}
      </Button>
    </>
  );
}
