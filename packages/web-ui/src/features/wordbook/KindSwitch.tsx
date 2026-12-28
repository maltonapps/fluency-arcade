import {
  BOOK_KINDS,
  type BookKind,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import { NO_FILTERS } from "@fluency-arcade/core/features/wordbook/wordbookFilter";

import type { Translator } from "../../i18n/translator.ts";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import w from "./wordbook.module.css";
import s from "./wordStatsPage.module.css";

/**
 * WORDS / PHRASES over the groups (#1047), in the look of the Progress
 * page's window switch: each a link to its URL, keeping the search and
 * filters. PHRASES is disabled while a topic is set, as only words carry
 * topics. In the skeleton (no `shown`) it is static text with no kind on.
 */
export function KindSwitch({
  t,
  shown,
}: {
  t: Translator;
  shown?: { site: WordbookSite; nav: WordbookNav };
}) {
  const nav = shown?.nav;
  const kind = nav?.asked.kind;
  const off = (k: BookKind) =>
    k === "phrases" && nav?.asked.filters.topic !== NO_FILTERS.topic;

  return (
    <nav
      aria-label={t("wordbook.kindsLabel")}
      className={`${s.switch} ${w.kinds}`}
    >
      {BOOK_KINDS.map((k) => {
        const className = k === kind ? s.switchOn : s.switchLink;
        const text = t(`wordbook.kinds.${k}`);

        return !shown ? (
          <span key={k} className={className}>
            {text}
          </span>
        ) : (
          <shown.site.PlaceLink
            key={k}
            href={shown.nav.kindHref(k)}
            aria-current={k === kind ? "page" : undefined}
            aria-disabled={off(k) || undefined}
            className={className}
            onClick={(e) => {
              shown.nav.onKind?.(e, k);
            }}
          >
            {text}
          </shown.site.PlaceLink>
        );
      })}
    </nav>
  );
}
