import { useTranslations } from "use-intl";

import u from "../../components/ui/ui.module.css";

/**
 * A group's count as its header shows it, `12`, or `3/12` while filtered
 * (`matched` set), and as screen readers hear it: "12 items", "3 of 12 items".
 */
export function GroupCount({
  matched,
  total,
}: {
  matched: number | null;
  total: number;
}) {
  const t = useTranslations("wordbook");

  return (
    <>
      <span aria-hidden="true">
        {matched === null ? total : t("filteredCount", { n: matched, total })}
      </span>
      <span className={u.srOnly}>
        {matched === null
          ? t("groupCountAria", { n: total })
          : t("groupFilteredAria", { n: matched, total })}
      </span>
    </>
  );
}
