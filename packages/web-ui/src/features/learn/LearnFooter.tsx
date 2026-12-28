import type { PackShell } from "@fluency-arcade/core/packs/types";

import { learnCourses, learnPath } from "./learnPage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";

/** The learn page's footer: the pack's credits and the other courses learned from its base language. */
export function LearnFooter({
  site,
  packId,
  pack,
}: {
  site: LearnSite;
  packId: string;
  pack: PackShell;
}) {
  const { t, Link } = site;

  const others = learnCourses().filter(
    (p) => p.base.code === pack.meta.base.code && p.id !== packId,
  );
  const credits = pack.meta.credits ?? [];

  return (
    <footer className={l.footer}>
      {credits.length > 0 && (
        <p className={l.credits}>
          {t("creditsLabel")}{" "}
          {credits.map((c, i) => (
            <span key={c.url}>
              {i > 0 && "; "}
              <a href={c.url} target="_blank" rel="noreferrer">
                {c.author}, {c.name}
              </a>{" "}
              ({c.licence})
            </span>
          ))}
        </p>
      )}
      {others.length > 0 && (
        <nav className={l.languages} aria-label={t("learn.otherLanguages")}>
          {others.map((p) => (
            <Link
              key={p.id}
              href={learnPath(p)}
              lang={p.target.code}
              dir={p.target.dir}
            >
              {p.target.nativeName.toLocaleUpperCase(p.target.code)}
            </Link>
          ))}
        </nav>
      )}
    </footer>
  );
}
