import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import { listPacks } from "@fluency-arcade/core/packs/index";
import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { FONT_CREDITS } from "@/config/credits";
import { siteCopy } from "@/config/site";
import { LIBRARY_CREDITS } from "@/features/legal/credits";
import { LegalScreen } from "@/features/legal/LegalScreen";

import n from "@/components/nav.module.css";

// A page outside a pack: in the default interface language, named so no cookie is read.
const legalText = () =>
  getTranslations({ locale: DEFAULT_INTERFACE_LANG, namespace: "legal" });

/** Languages named in the page's language: a pack names its target in its own base language. */
const names = new Intl.DisplayNames([DEFAULT_INTERFACE_LANG], {
  type: "language",
});
const languageName = (code: string) => names.of(code) ?? code;

export async function generateMetadata(): Promise<Metadata> {
  const t = await legalText();

  return indexedMetadata(await siteCopy(), "/credits", t("creditsTitle"));
}

/**
 * The Credits: every pack's sources from the registry, the runtime
 * libraries worked out from `package.json` before the build, and the fonts. Rendered
 * on the server, so the credits are in the HTML.
 */
export default async function CreditsPage() {
  const t = await legalText();

  return (
    <LegalScreen screen="credits">
      <p>{t("creditsThanks", { game: GAME_NAME })}</p>

      <h2>{t("creditsPacks")}</h2>
      {listPacks().map((pack) => (
        <section key={pack.id}>
          <h3>
            {pack.base.code === DEFAULT_INTERFACE_LANG
              ? pack.target.name
              : t("creditsCourseFor", {
                  target: languageName(pack.target.code),
                  base: languageName(pack.base.code),
                })}
          </h3>
          <ul>
            {(pack.credits ?? []).map((c) => (
              <li key={c.url}>
                {t.rich("creditSource", {
                  author: c.author,
                  name: c.name,
                  licence: c.licence,
                  link: (chunks) => <a href={c.url}>{chunks}</a>,
                })}
                <span className={n.creditUsage}>{c.usage}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <h2>{t("creditsLibraries")}</h2>
      <ul>
        {LIBRARY_CREDITS.map((lib) => (
          <li key={lib.name}>
            {t.rich("creditItem", {
              name: lib.name,
              licence: lib.licence,
              link: (chunks) =>
                lib.url ? <a href={lib.url}>{chunks}</a> : chunks,
            })}
          </li>
        ))}
      </ul>

      <h2>{t("creditsFonts")}</h2>
      <ul>
        {FONT_CREDITS.map((font) => (
          <li key={font.family}>
            {t.rich("creditItem", {
              name: font.family,
              licence: font.licence,
              link: (chunks) => <a href={font.url}>{chunks}</a>,
            })}
          </li>
        ))}
      </ul>
    </LegalScreen>
  );
}
