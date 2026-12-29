import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";

import type { Translator } from "../../i18n/translator.ts";

import c from "./wordCard.module.css";

const TAG_CLASS = {
  due: c.tagDue,
  learning: c.tagLearning,
  new: c.tagNew,
  solid: c.tagSolid,
} as const;

/** An item's label as a tag in its colour (DUE, LEARNING, NEW, SOLID), on its word card and its word stats page. */
export function LabelTag({ t, label }: { t: Translator; label: Label }) {
  return (
    <span className={`${c.tag} ${TAG_CLASS[label]}`}>
      {t(`wordbook.labels.${label}`)}
    </span>
  );
}
