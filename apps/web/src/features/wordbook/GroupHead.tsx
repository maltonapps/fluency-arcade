import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { LabelMeter } from "@fluency-arcade/web-ui/features/wordbook/LabelMeter.tsx";

import { chevron } from "./WordbookIcons";

import game from "../duel/game.module.css";
import w from "./wordbook.module.css";

/** Each label's header colour. */
export const LABEL_CLASS: Record<Label, string> = {
  due: w.labelDue,
  learning: w.labelLearning,
  new: w.labelNew,
  solid: w.labelSolid,
};

/**
 * A group's count as its header shows it, `12`, or `3/12` while filtered
 * (`matched` set), and as screen readers hear it: "12 items", "3 of 12 items".
 */
export function GroupCount({
  matched,
  total,
}: {
  matched: number | null;
  total: number;
}) {
  const t = useTranslations("wordbook");

  return (
    <>
      <span aria-hidden="true">
        {matched === null ? total : t("filteredCount", { n: matched, total })}
      </span>
      <span className={game.srOnly}>
        {matched === null
          ? t("groupCountAria", { n: total })
          : t("groupFilteredAria", { n: matched, total })}
      </span>
    </>
  );
}

/**
 * What a label's group header shows, inside the Book's folding button or the
 * skeleton's block, both in the group's `<h3>`: the meter, the name (`nameId`
 * names the group), the count, the label's line (wide screens only) and the
 * caret.
 */
export function GroupHead({
  label,
  name,
  nameId,
  line,
  count,
}: {
  label: Label;
  name: string;
  nameId?: string;
  line: string;
  count: ReactNode;
}) {
  return (
    <>
      <LabelMeter label={label} />
      <span id={nameId} className={w.groupName}>
        {name}
      </span>
      <span className={w.groupCount}>{count}</span>
      <span className={w.groupLine}>{line}</span>
      {chevron}
    </>
  );
}
