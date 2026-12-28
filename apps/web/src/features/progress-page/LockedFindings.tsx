import type { WeakSpot } from "@fluency-arcade/core/features/wordbook/wordbook";
import { useTranslations } from "next-intl";

import { LockIcon } from "../../components/icons/LockIcon";
import { LockedLink } from "../premium/LockedLink";
import { progressHref } from "./progressUrl";

import l from "../premium/locked.module.css";
import f from "./findings.module.css";

/** The locked trouble words' block widths in px, as round 80's board draws them. */
const WORDS = [96, 70, 110, 60];

/** The trouble words after the first, for a free account: a block and a lock each, one link over them all. */
export function LockedTrouble({ count }: { count: number }) {
  const t = useTranslations();

  return (
    <li className={f.lockedRows}>
      <LockedLink
        name={t("wordbook.focus.troubleTitle")}
        from={progressHref("4w")}
        className={f.lockedLink}
      >
        {WORDS.slice(0, count).map((width) => (
          <span key={width} className={f.troubleRow}>
            <span className={l.ghost} style={{ width }} />
            <LockIcon className={l.lock} />
          </span>
        ))}
      </LockedLink>
    </li>
  );
}

/** Each weak spot's caption, its row's own room and its two blocks' widths in px. */
const SPOTS = {
  weakTopic: { caption: "weakTopicTitle", row: "", name: 170, figures: 80 },
  weakWay: {
    caption: "tripsTitle",
    row: f.tripsRow,
    name: 140,
    figures: 120,
  },
  mixedUp: { caption: "mixedTitle", row: f.pairRow, name: 190, figures: 60 },
  slow: { caption: "slowTitle", row: f.slowRow, name: 100, figures: 90 },
} as const;

/** One of WEAK SPOTS' parts for a free account: its caption over a block for its name, one for its figures, and a lock. */
export function LockedSpot({ spot }: { spot: WeakSpot }) {
  const t = useTranslations();
  const { caption, row, name, figures } = SPOTS[spot];
  const title = t(`wordbook.focus.${caption}`);

  return (
    <LockedLink name={title} from={progressHref("4w")} className={f.part}>
      <span className={f.caption}>{title}</span>
      <span className={`${f.weakRow} ${row}`}>
        <span className={f.lockedName}>
          <span className={l.ghost} style={{ width: name }} />
          <span
            className={`${l.ghost} ${l.ghostSmall}`}
            style={{ width: figures }}
          />
        </span>
        <LockIcon className={l.lock} />
      </span>
    </LockedLink>
  );
}
