import { ChevronIcon } from "../../components/icons/ChevronIcon.tsx";
import type { Translator } from "../../i18n/translator.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import b from "./boards.module.css";

/** GALLERY and ALL PROGRESS, PROGRESS's two ways on (board Pg53Entry; GALLERY since round 79). */
export function ProgressLinks({
  t,
  site: { Link, galleryHref, progressHref },
}: {
  t: Translator;
  site: Pick<WordbookSite, "Link" | "galleryHref" | "progressHref">;
}) {
  const links = [
    { href: galleryHref, name: t("gallery.title") },
    { href: progressHref, name: t("wordbook.progress.allProgress") },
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
