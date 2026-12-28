import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ReactNode } from "react";

import { LabelMeter } from "./LabelMeter.tsx";
import { chevron } from "./WordbookIcons.tsx";

import w from "./wordbook.module.css";

/** Each label's header colour. */
export const LABEL_CLASS: Record<Label, string> = {
  due: w.labelDue,
  learning: w.labelLearning,
  new: w.labelNew,
  solid: w.labelSolid,
};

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
