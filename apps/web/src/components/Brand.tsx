import { GAME_NAME } from "@fluency-arcade/core/config/game";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { preload } from "react-dom";

import b from "@fluency-arcade/web-ui/components/brand.module.css";

import n from "./nav.module.css";

/**
 * The hi-score bars logo (public/brand/). In the hub's top bar it is the
 * page heading: the icon and the FLUENCY / ARCADE wordmark, a quiet link to
 * the language screen whose only signs are the hover and the focus ring
 * (board LangHomeC); a public language page has its own (`PublicBrand`). Centred over the language
 * step's heading it adds the streak meter and plays its rise once; there it
 * is the page's largest paint, so its sprite sheet is preloaded with the HTML
 * rather than found late in the CSS.
 *
 * A server component, so its text is read on the server: a client screen
 * gets it as a prop.
 */
export async function Brand({ place }: { place: "topBar" | "languageStep" }) {
  if (place === "languageStep") {
    preload("/brand/logo-rise.png", { as: "image", fetchPriority: "high" });

    return <span className={n.logoRise} role="img" aria-label={GAME_NAME} />;
  }

  const t = await getTranslations();

  return (
    <h1 className={n.brandHeading}>
      <Link
        href="/language"
        className={b.brandLink}
        aria-label={t("nav.logoAria", { game: GAME_NAME })}
      >
        <span className={b.logoBar} aria-hidden="true" />
      </Link>
    </h1>
  );
}
