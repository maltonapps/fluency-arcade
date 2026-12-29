import type { Translator } from "../../i18n/translator.ts";

import b from "./boards.module.css";

/**
 * The DUE count's line under it: "+n TOMORROW", its room kept when there
 * are none (the text unseen, so it takes as many lines), a block while
 * `tomorrow` loads (null).
 */
export function DueTomorrow({
  t,
  tomorrow,
}: {
  t: Translator;
  tomorrow: number | null;
}) {
  const text = t("wordbook.progress.tomorrow", { n: tomorrow ?? 0 });

  return tomorrow ? (
    <span className={b.tomorrow}>{text}</span>
  ) : (
    <span
      className={`${b.tomorrow} ${tomorrow === null ? `${b.block} ${b.unseen}` : b.empty}`}
      aria-hidden="true"
    >
      {text}
    </span>
  );
}
