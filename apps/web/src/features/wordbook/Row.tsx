import { labelMeta } from "@fluency-arcade/core/features/wordbook/labelText";
import type { GroupedEntry } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";

import { wordStatsQuery } from "@/features/wordbook/wordStats";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { OpenDetails } from "./OpenDetails";
import { chevron } from "./WordbookIcons";

import w from "./wordbook.module.css";

const TONE_CLASS = { good: w.good, bad: w.bad } as const;

/**
 * One item of a label's group: its words and its label's stat; pressing it
 * opens its word card. At phone width an open row's stat moves under its
 * words, as one line.
 */
export function Row({
  id,
  pack,
  entry,
  at,
  open,
  onToggle,
}: {
  id: string;
  pack: LanguagePack;
  entry: GroupedEntry;
  /** When the labels were worked out, for the comes-back line. */
  at: Date;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = mainMeaning(item);
  const meta = labelMeta(entry.label, entry, t);
  // Pressing, hovering or focusing fetches the stats, so most opens show them
  // at once (a tap starts the fetch on pointerdown, before its click).
  const prefetch = async () => {
    try {
      await queryClient.query(wordStatsQuery(pack.meta.id, entry.itemId));
    } catch {
      // Nothing to show yet: opening the row asks again and shows the failure.
    }
  };

  return (
    <li className={`${w.row} ${open ? w.rowOpen : ""}`}>
      <Button
        className={w.head}
        onClick={onToggle}
        onPointerDown={() => {
          void prefetch();
        }}
        onPointerEnter={() => {
          void prefetch();
        }}
        onFocus={() => {
          void prefetch();
        }}
        aria-expanded={open}
        aria-controls={`${id}-details`}
      >
        <span className={w.words}>
          <LangSpan t={targetText(target, item)} className={w.target} />
          {/* At phone width the meaning stops at two lines; the title holds all of it. */}
          <span className={w.base} title={baseWord}>
            <LangSpan t={langText(base, baseWord)} />
          </span>
        </span>
        <span className={w.metaLine}>
          <span className={meta.tone ? TONE_CLASS[meta.tone] : ""}>
            {meta.main}
          </span>{" "}
          · {meta.sub}
        </span>
        <RowMeta {...meta} />
        {chevron}
      </Button>
      {open && (
        <OpenDetails id={`${id}-details`} pack={pack} entry={entry} at={at} />
      )}
    </li>
  );
}

/** The row's right side: its label's stat, and the line under it. */
function RowMeta({ main, sub, tone }: ReturnType<typeof labelMeta>) {
  return (
    <span className={w.meta}>
      <span className={`${w.metaMain} ${tone ? TONE_CLASS[tone] : ""}`}>
        {main}
      </span>
      <span className={w.metaSub}>{sub}</span>
    </span>
  );
}
