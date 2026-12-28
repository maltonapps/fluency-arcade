import { useTranslations } from "next-intl";

import { Dialog } from "@fluency-arcade/web-ui/components/ui/Dialog.tsx";

import { FilterFields } from "./FilterFields";
import type { WordbookNav } from "./useWordbookNav";

import w from "./wordbook.module.css";

/** FILTER's dialog: the Game and Difficulty filters, and CLEAR FILTERS while any is on. */
export function FilterDialog({
  nav,
  onClose,
}: {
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
        <FilterFields nav={nav} onClear={onClose} />
      </div>
    </Dialog>
  );
}
