import { useTranslations } from "use-intl";

import { Dialog } from "../../components/ui/Dialog.tsx";
import { FilterFields } from "./FilterFields.tsx";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import w from "./wordbook.module.css";

/** FILTER's dialog: the Game and Difficulty filters, and CLEAR FILTERS while any is on. */
export function FilterDialog({
  site,
  nav,
  onClose,
}: {
  site: WordbookSite;
  nav: WordbookNav;
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <Dialog
      title={t("wordbook.filterTitle")}
      closeLabel={t("title.close")}
      onClose={onClose}
      className={w.filterDialog}
    >
      {/* Scrolls when the options are taller than the dialog; the title and × stay put. */}
      <div className={w.filterBody}>
        <FilterFields site={site} nav={nav} onClear={onClose} />
      </div>
    </Dialog>
  );
}
