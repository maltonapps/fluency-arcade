import Link from "next/link";
import { useTranslations } from "next-intl";

import { progressHref } from "@fluency-arcade/web-ui/features/progress-page/progressUrl.ts";

import { ChevronIcon } from "../../components/icons/ChevronIcon";

import b from "./boards.module.css";

/** GALLERY and ALL PROGRESS, PROGRESS's two ways on (board Pg53Entry; GALLERY since round 79). */
export function ProgressLinks() {
  const t = useTranslations();
  const links = [
    { href: "/wordbook/gallery", name: t("gallery.title") },
    { href: progressHref("4w"), name: t("wordbook.progress.allProgress") },
  ];

  return (
    <div className={b.more}>
      {links.map(({ href, name }) => (
        <Link key={href} href={href} className={b.moreLink}>
          {name}
          <ChevronIcon className={b.moreIcon} />
        </Link>
      ))}
    </div>
  );
}
