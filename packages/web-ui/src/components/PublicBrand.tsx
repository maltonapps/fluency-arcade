import { GAME_NAME } from "@fluency-arcade/core/config/game";
import type { ComponentProps, ElementType } from "react";

import type { Translator } from "../i18n/translator.ts";

import b from "./brand.module.css";

/** The logo on a public page: a plain link home, not the page's heading, since the language's or the game's name is. */
export function PublicBrand({
  t,
  Link,
}: {
  t: Translator;
  /** The site's own link. */
  Link: ElementType<ComponentProps<"a"> & { href: string }>;
}) {
  return (
    <Link
      href="/"
      className={b.brandLink}
      aria-label={t("learn.logoAria", { game: GAME_NAME })}
    >
      <span className={b.logoBar} aria-hidden="true" />
    </Link>
  );
}
