import { focusKindName } from "@fluency-arcade/core/features/wordbook/focusKindName";
import type {
  WeakWay,
  WeakWayKind,
} from "@fluency-arcade/core/features/wordbook/weakWay";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useId } from "react";

import type { ProgressSite } from "./progressSite.ts";

import f from "./findings.module.css";

/** The game each weak way's PLAY names in its label. */
const GAME: Record<WeakWayKind, "wordbies" | "listening" | "study"> = {
  toTarget: "wordbies",
  toBase: "wordbies",
  gap: "study",
  listening: "listening",
  typing: "wordbies",
};

/** TRIPS YOU UP (#592): the weak way's name over its share right and the rest's, and PLAY into a game that practises it. */
export function TripsYouUp({
  site,
  pack,
  weak: { way, right, rest },
}: {
  site: ProgressSite;
  pack: PackShell;
  weak: WeakWay;
}) {
  const { t } = site;
  const id = useId();
  const name =
    way === "listening" || way === "typing"
      ? t(`wordbook.focus.ways.${way}`)
      : focusKindName(way, pack, t);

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
        <site.Link
          href={site.practiceHref({ way })}
          aria-label={t(`wordbook.focus.tripsPlayAria.${GAME[way]}`, {
            name: name.toLowerCase(),
          })}
          className={f.action}
        >
          {t("wordbook.play")}
        </site.Link>
      </div>
    </div>
  );
}
