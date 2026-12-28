import Link from "next/link";
import { useTranslations } from "next-intl";

import { BookIcon } from "@fluency-arcade/web-ui/components/icons/BookIcon.tsx";

import { MenuItem } from "../../components/ui/Menu";

import a from "../account/account.module.css";

/** The account menu's Wordbook row, with the missed count when there is one. */
export function WordbookRow({
  missed,
  href,
}: {
  /** The missed count, read with the page. */
  missed: number | null;
  /** Where the row leads (`useWordbookHref`). */
  href: string;
}) {
  const t = useTranslations();

  // The row shows the missed count as a bare number; its label says what it counts.
  const wordbookAria = !missed
    ? undefined
    : missed === 1
      ? t("wordbook.missedRowAriaOne")
      : t("wordbook.missedRowAria", { n: missed });

  return (
    <MenuItem asChild>
      <Link href={href} className={a.menuRow} aria-label={wordbookAria}>
        <BookIcon className={a.wordbookIcon} />
        <span className={a.menuRowName}>{t("wordbook.title")}</span>
        {missed ? <span className={a.menuWordbookCount}>{missed}</span> : null}
        <span aria-hidden="true">&gt;</span>
      </Link>
    </MenuItem>
  );
}
