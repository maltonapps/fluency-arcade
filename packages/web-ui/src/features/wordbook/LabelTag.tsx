import type { Label } from "@fluency-arcade/core/features/wordbook/itemLabel";
import { useTranslations } from "use-intl";

import c from "./wordCard.module.css";

const TAG_CLASS = {
  due: c.tagDue,
  learning: c.tagLearning,
  new: c.tagNew,
  solid: c.tagSolid,
} as const;

/** An item's label as a tag in its colour (DUE, LEARNING, NEW, SOLID), on its word card and its word stats page. */
export function LabelTag({ label }: { label: Label }) {
  const t = useTranslations();

  return (
    <span className={`${c.tag} ${TAG_CLASS[label]}`}>
      {t(`wordbook.labels.${label}`)}
    </span>
  );
}
