import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { filtersOn } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { FilterDialog } from "./FilterDialog.tsx";
import { funnel } from "./WordbookIcons.tsx";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import w from "./wordbook.module.css";

/**
 * The search, and FILTER, which opens the Game and Difficulty filters in a
 * dialog and counts the filters that are on.
 */
export function Filters({
  site,
  nav,
}: {
  site: WordbookSite;
  nav: WordbookNav;
}) {
  const t = useTranslations();

  const [open, setOpen] = useState(false);
  const { filters } = nav.asked;
  const on = filtersOn(filters);

  return (
    <div
      className={w.tools}
      role="search"
      aria-label={t("wordbook.toolsLabel")}
    >
      <span data-focus-field className={w.searchField}>
        <input
          type="search"
          className={w.search}
          aria-label={t("wordbook.search")}
          autoComplete="off"
          spellCheck={false}
          maxLength={WORDBOOK.searchMax}
          value={filters.text}
          onChange={(e) => nav.refine({ ...filters, text: e.target.value })}
        />
      </span>
      <Button
        className={`${w.filterOpen} ${on > 0 ? w.filterOn : ""}`}
        aria-haspopup="dialog"
        aria-label={on > 0 ? t("wordbook.filterOn", { n: on }) : undefined}
        onClick={() => setOpen(true)}
      >
        {funnel}
        {t("wordbook.filterButton")}
        {on > 0 && <span className={w.filterCount}>{on}</span>}
      </Button>
      {open && (
        <FilterDialog site={site} nav={nav} onClose={() => setOpen(false)} />
      )}
    </div>
  );
}
