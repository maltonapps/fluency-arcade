import { useTranslations } from "use-intl";

import { Filters } from "./Filters.tsx";
import { KindSwitch } from "./KindSwitch.tsx";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import w from "./wordbook.module.css";

/** The row over the groups (board Wb52List): WORDS / PHRASES (#1047), the search and FILTER. */
export function ListHead({
  site,
  nav,
}: {
  site: WordbookSite;
  nav: WordbookNav;
}) {
  const t = useTranslations();

  return (
    <div className={w.listHead}>
      <KindSwitch t={t} shown={{ site, nav }} />
      <Filters site={site} nav={nav} />
    </div>
  );
}
