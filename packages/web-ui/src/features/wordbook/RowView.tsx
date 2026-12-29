import { labelMeta } from "@fluency-arcade/core/features/wordbook/labelText";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import { findItem } from "@fluency-arcade/core/packs/index";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { LangSpan } from "../../components/LangSpan.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { chevron } from "./WordbookIcons.tsx";
import type { RowProps } from "./wordbookSite.ts";

import w from "./wordbook.module.css";

const TONE_CLASS = { good: w.good, bad: w.bad } as const;

/**
 * One item of a label's group: its words and its label's stat; pressing it
 * opens its word card. At phone width an open row's stat moves under its
 * words, as one line.
 */
export function RowView({
  id,
  nav,
  pack,
  entry,
  onIntent,
  children,
}: Pick<RowProps, "id" | "nav" | "pack" | "entry"> & {
  /** Runs as the row is pressed, hovered or focused, so its stats are read before it opens (a tap starts on pointerdown, before its click). */
  onIntent: () => void;
  /** The open row's `Details`, once its stats have arrived. */
  children: ReactNode;
}) {
  const t = useTranslations();
  const open = nav.open === entry.itemId;
  const item = findItem(pack, entry.itemId);

  if (!item) {
    return null;
  }

  const { target, base } = pack.meta;
  const baseWord = mainMeaning(item);
  const meta = labelMeta(entry.label, entry, t);

  return (
    <li className={`${w.row} ${open ? w.rowOpen : ""}`}>
      <Button
        className={w.head}
        onClick={() => {
          nav.toggle(entry.itemId);
        }}
        onPointerDown={onIntent}
        onPointerEnter={onIntent}
        onFocus={onIntent}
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
      {children}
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
