import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import { listPacks } from "@fluency-arcade/core/packs/index";

import type { Translator } from "../../i18n/translator.ts";
import { FONT_CREDITS } from "./creditLists.ts";
import type { LibraryCredit } from "./credits.ts";

import l from "./legal.module.css";

/** Languages named in the page's language: a pack names its target in its own base language. */
const names = new Intl.DisplayNames([DEFAULT_INTERFACE_LANG], {
  type: "language",
});
const languageName = (code: string) => names.of(code) ?? code;

/** The Credits: every pack's sources from the registry, the runtime libraries of the site showing them, and the fonts. */
export function CreditsText({
  t,
  libraries,
}: {
  t: Translator;
  /** Worked out from each app's `package.json` (`pnpm credits:libraries`). */
  libraries: readonly LibraryCredit[];
}) {
  return (
    <>
      <p>{t("legal.creditsThanks", { game: GAME_NAME })}</p>

      <h2>{t("legal.creditsPacks")}</h2>
      {listPacks().map((pack) => (
        <section key={pack.id}>
          <h3>
            {pack.base.code === DEFAULT_INTERFACE_LANG
              ? pack.target.name
              : t("legal.creditsCourseFor", {
                  target: languageName(pack.target.code),
                  base: languageName(pack.base.code),
                })}
          </h3>
          <ul>
            {(pack.credits ?? []).map((c) => (
              <li key={c.url}>
                {t.rich("legal.creditSource", {
                  author: c.author,
                  name: c.name,
                  licence: c.licence,
                  link: (chunks) => <a href={c.url}>{chunks}</a>,
                })}
                <span className={l.creditUsage}>{c.usage}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <h2>{t("legal.creditsLibraries")}</h2>
      <ul>
        {libraries.map((lib) => (
          <li key={lib.name}>
            {t.rich("legal.creditItem", {
              name: lib.name,
              licence: lib.licence,
              link: (chunks) =>
                lib.url ? <a href={lib.url}>{chunks}</a> : chunks,
            })}
          </li>
        ))}
      </ul>

      <h2>{t("legal.creditsFonts")}</h2>
      <ul>
        {FONT_CREDITS.map((font) => (
          <li key={font.family}>
            {t.rich("legal.creditItem", {
              name: font.family,
              licence: font.licence,
              link: (chunks) => <a href={font.url}>{chunks}</a>,
            })}
          </li>
        ))}
      </ul>
    </>
  );
}
