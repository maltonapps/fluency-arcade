import type { LangText } from "@fluency-arcade/core/game/types";
import { Fragment } from "react";

import u from "./ui/ui.module.css";

/**
 * A grammar point's forms (`mon/ma/mes/…`, one long word) tagged with their
 * language, a line free to break after each slash before anywhere else.
 * Screen readers hear the forms as the pack writes them: a `<wbr>` would
 * read as a space ("이/ 가").
 */
export function GrammarForm({
  t,
  className,
}: {
  t: LangText;
  className?: string;
}) {
  return (
    <span lang={t.lang} dir={t.dir} className={className}>
      <span className={u.srOnly}>{t.text}</span>
      <span aria-hidden="true">
        {t.text.split("/").map((part, i) => (
          // Index keys: the text is fixed while shown.
          <Fragment key={i}>
            {i > 0 && (
              <>
                /<wbr />
              </>
            )}
            {part}
          </Fragment>
        ))}
      </span>
    </span>
  );
}
