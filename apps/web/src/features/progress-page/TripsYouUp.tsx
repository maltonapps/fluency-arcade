import { WORDBIES_ID } from "@fluency-arcade/core/config/game";
import { focusKindName } from "@fluency-arcade/core/features/wordbook/focusKindName";
import type {
  WeakWay,
  WeakWayKind,
} from "@fluency-arcade/core/features/wordbook/weakWay";
import { gameHref } from "@fluency-arcade/core/game/gamePaths";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useId } from "react";

import f from "./findings.module.css";

/** Where each weak way's PLAY opens, and the game its label names: each saves its param as the player's own setting. */
const PLAY: Record<
  WeakWayKind,
  { href: string; game: "wordbies" | "listening" | "study" }
> = {
  toTarget: {
    href: `${gameHref(WORDBIES_ID)}?direction=toTarget`,
    game: "wordbies",
  },
  toBase: {
    href: `${gameHref(WORDBIES_ID)}?direction=toBase`,
    game: "wordbies",
  },
  gap: { href: "/study/session?type=gap-guard", game: "study" },
  listening: { href: gameHref("listening"), game: "listening" },
  typing: {
    href: `${gameHref(WORDBIES_ID)}?difficulty=normal`,
    game: "wordbies",
  },
};

/** TRIPS YOU UP (#592): the weak way's name over its share right and the rest's, and PLAY into a game that practises it. */
export function TripsYouUp({
  pack,
  weak: { way, right, rest },
}: {
  pack: LanguagePack;
  weak: WeakWay;
}) {
  const t = useTranslations();
  const id = useId();
  const name =
    way === "listening" || way === "typing"
      ? t(`wordbook.focus.ways.${way}`)
      : focusKindName(way, pack, t);
  const { href, game } = PLAY[way];

  return (
    <div role="group" aria-labelledby={id} className={f.part}>
      <h3 id={id} className={f.caption}>
        {t("wordbook.focus.tripsTitle")}
      </h3>
      <div className={`${f.weakRow} ${f.tripsRow}`}>
        <span className={f.weakTopic}>
          <span className={f.weakName}>{name.toUpperCase()}</span>
          <span className={f.weakSolid}>
            {t(
              way === "typing"
                ? "wordbook.focus.tripsTyping"
                : "wordbook.focus.tripsRight",
              { right, rest },
            )}
          </span>
        </span>
        <Link
          href={href}
          aria-label={t(`wordbook.focus.tripsPlayAria.${game}`, {
            name: name.toLowerCase(),
          })}
          className={f.action}
        >
          {t("wordbook.play")}
        </Link>
      </div>
    </div>
  );
}
