"use client";

import {
  type AskedScript,
  FIRST_SCRIPT,
  SCRIPT_ANSWERS,
  type ScriptAnswer,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { ToggleGroup } from "@fluency-arcade/web-ui/components/ui/ToggleGroup.tsx";

import { ScriptTileContent } from "./ScriptTileContent";

import l from "./level.module.css";

const ANSWERS = Object.keys(SCRIPT_ANSWERS) as ScriptAnswer[];

/**
 * CAN YOU READ …? (#790), the first step on a pack not written in latin
 * letters: YES and NOT YET in WHERE ARE YOU?'s tiles, YES picked at first,
 * then CONTINUE.
 */
export function ScriptStep({
  pack,
  script,
  busy,
  onContinue,
}: {
  pack: PackShell;
  script: AskedScript;
  busy: boolean;
  onContinue: (answer: ScriptAnswer) => void;
}) {
  const t = useTranslations();

  const [answer, setAnswer] = useState<ScriptAnswer>(FIRST_SCRIPT);

  return (
    <>
      <h2 className={l.heading}>{t(`levelCheck.script.${script}.heading`)}</h2>
      <ToggleGroup
        label={t(`levelCheck.script.${script}.label`)}
        options={ANSWERS}
        value={answer}
        onValueChange={setAnswer}
        className={`${l.whereTiles} ${l.pairTiles}`}
        optionClassName={() => l.whereTile}
        renderOption={(a) => (
          <ScriptTileContent answer={a} script={script} pack={pack} />
        )}
      />
      <Button
        variant="primary"
        className={l.go}
        aria-disabled={busy}
        onClick={() => {
          onContinue(answer);
        }}
      >
        {t("levelCheck.continue")}
      </Button>
    </>
  );
}
