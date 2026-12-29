import { DEFAULT_PACK_ID, GAME_NAME } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { DEFAULT_INTERFACE_LANG } from "@fluency-arcade/core/i18n/interfaceLangs";
import { getPackShell } from "@fluency-arcade/core/packs/index";
import { createTranslator } from "use-intl";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";
import { PublicBrand } from "@fluency-arcade/web-ui/components/PublicBrand.tsx";

import l from "@fluency-arcade/web-ui/features/learn/learn.module.css";
import g from "@fluency-arcade/web-ui/features/learn/learnGame.module.css";

/** A 404 or an error, in the Learn pages' look, and in the default language, as error pages are in every course. */
export function MessagePage({ message }: { message: "notFound" | "error" }) {
  const t = createTranslator({ locale: DEFAULT_INTERFACE_LANG, messages: en });

  const name =
    message === "notFound" ? t("notFound.pageTitle") : t("error.title");

  return (
    <div
      className={l.page}
      // Inside a course's page the document is in that course's language.
      lang={DEFAULT_INTERFACE_LANG}
      style={packVars(getPackShell(DEFAULT_PACK_ID))}
    >
      <title>{`${name} · ${GAME_NAME}`}</title>
      <meta name="robots" content="noindex" />
      <header className={l.bar}>
        <PublicBrand t={t} Link="a" />
      </header>
      <main className={l.main}>
        <section className={l.hero}>
          <h1 className={g.title}>{t(`${message}.title`)}</h1>
          <p className={l.lead}>{t(`${message}.body`)}</p>
        </section>
      </main>
    </div>
  );
}
