import type { DueItem } from "@fluency-arcade/core/features/wordbook/dueToday";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import type { WordbookSite } from "./wordbookSite.ts";

import b from "./boards.module.css";

/** PROGRESS's DUE tile: its count (`children`, a link to the DUE group while it has items) with PRACTISE beside it. */
export function DueCount({
  site: { PractiseLink },
  pack,
  className,
  due,
  children,
}: {
  site: WordbookSite;
  pack: LanguagePack;
  /** The tile's own classes, its label's colour among them. */
  className: string;
  /** Every DUE item, whatever the search and filters show. */
  due: readonly DueItem[];
  children: ReactNode;
}) {
  const t = useTranslations();

  return (
    <div className={`${className} ${b.dueTile}`}>
      {children}
      <PractiseLink pack={pack} due={due} className={b.practise}>
        {t("wordbook.focus.practise")}
      </PractiseLink>
    </div>
  );
}
