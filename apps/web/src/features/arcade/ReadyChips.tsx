"use client";

import {
  type ArcadeGame,
  isSpoken,
} from "@fluency-arcade/core/features/arcade/arcadeGames";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useEffectEvent, useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";
import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";
import {
  keyOwnedElsewhere,
  numberKey,
} from "@fluency-arcade/web-ui/lib/keys.ts";

import { HeadphonesIcon } from "../../components/icons/HeadphonesIcon";
import { KeyTag } from "../duel/ReadyStart";
import type { StepChip } from "./useChips";

import c from "./chips.module.css";

/** The chips' icons in the chip sheet. */
const ICON = { bars: c.iconBars, speech: c.iconSpeech } as const;

/**
 * A game's row under START (#859, round 65 option A, boards Rd65AU*): the
 * difficulty chip (key 1), which a tap steps, Wordbies' language chip (key
 * 2, round 75 option C, #1252), and ? for HOW TO PLAY (`howTo`), then a
 * spoken game's headphones mark (#1036), and out of the row's flow what a
 * Learn page chose to play (`chosen`, Avalanche run's grammar point,
 * #1031). Nothing in the row changes size as a chip steps: each is as wide
 * as its widest value.
 */
export function ReadyChips({
  game,
  difficulty,
  language,
  howTo,
  chosen,
}: {
  game: ArcadeGame;
  difficulty: StepChip;
  /** The language answered in, for a game that has the choice (Wordbies). */
  language?: StepChip;
  howTo: ReactNode;
  chosen?: ReactNode;
}) {
  const t = useTranslations();
  const [howToOpen, setHowToOpen] = useState(false);
  const chips = language ? [difficulty, language] : [difficulty];
  const keyFromEffect = useEffectEvent((n: number) => {
    chips[n - 1]?.onStep();
  });

  // Key 2 is read even without a language chip, so it never falls through to the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = numberKey(e, 2);

      if (n === undefined || keyOwnedElsewhere(e)) {
        return;
      }

      e.preventDefault();
      keyFromEffect(n);
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <div className={c.chips} role="group" aria-label={t("readyChips.label")}>
        <Stepper chip={difficulty} n={1} icon="bars" />
        {language && <Stepper chip={language} n={2} icon="speech" />}
        <Button
          className={`${c.chip} ${c.help}`}
          aria-label={t("readyChips.howToAria")}
          aria-haspopup="dialog"
          onClick={() => setHowToOpen(true)}
        >
          <i className={`${c.icon} ${c.iconHelp}`} aria-hidden="true" />
        </Button>
        {isSpoken(game) && (
          <HeadphonesIcon
            label={t("arcadePage.needsSound")}
            className={c.spoken}
          />
        )}
        {chosen}
      </div>
      {howToOpen && (
        <Dialog
          title={t("title.howTo")}
          closeLabel={t("title.close")}
          onClose={() => setHowToOpen(false)}
          className={c.howToDialog}
        >
          {howTo}
        </Dialog>
      )}
    </>
  );
}

/**
 * A chip a tap or its number key steps: every value in one grid cell, only
 * the chosen one visible, so the chip keeps the widest one's width (CSS
 * only), with dots for where it sits.
 */
function Stepper({
  chip,
  n,
  icon,
}: {
  chip: StepChip;
  n: number;
  icon: keyof typeof ICON;
}) {
  const t = useTranslations();

  return (
    <Button
      className={c.chip}
      aria-label={t("readyChips.chipAria", {
        label: chip.label,
        value: chip.names[chip.at] ?? "",
      })}
      aria-keyshortcuts={String(n)}
      onClick={chip.onStep}
    >
      <KeyTag name={String(n)} />
      <i className={`${c.icon} ${ICON[icon]}`} aria-hidden="true" />
      <span className={c.value}>
        <span className={c.stack}>
          {chip.names.map((name, i) => (
            <span key={name} className={i === chip.at ? undefined : c.off}>
              {name}
            </span>
          ))}
        </span>
        <span className={c.dots} aria-hidden="true">
          {chip.names.map((name, i) => (
            <b key={name} className={i === chip.at ? c.on : undefined} />
          ))}
        </span>
      </span>
    </Button>
  );
}
