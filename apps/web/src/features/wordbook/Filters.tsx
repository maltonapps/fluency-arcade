import { WORDBOOK } from "@fluency-arcade/core/config/game";
import { filtersOn } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { FilterDialog } from "./FilterDialog";
import type { WordbookNav } from "./useWordbookNav";
import { funnel } from "./WordbookIcons";

import w from "./wordbook.module.css";

/**
 * The search, and FILTER, which opens the Game and Difficulty filters in a
 * dialog and counts the filters that are on.
 */
export function Filters({ nav }: { nav: WordbookNav }) {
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
      {open && <FilterDialog nav={nav} onClose={() => setOpen(false)} />}
    </div>
  );
}
