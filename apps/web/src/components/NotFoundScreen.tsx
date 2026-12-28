"use client";

import { getPackShell } from "@fluency-arcade/core/packs/index";
import { useTranslations } from "next-intl";

import { packVars } from "@fluency-arcade/web-ui/components/packVars.ts";

import { useChosenPackId } from "../features/language/ChosenPack";
import { ErrorMessage } from "./ErrorMessage";

import styles from "../features/duel/game.module.css";

/**
 * The 404 page, as the error page lays it out, in the chosen pack's font. It needs no pack, so it is its own fallback too.
 */
export function NotFoundScreen() {
  const t = useTranslations();

  const id = useChosenPackId();
  const pack = id == null ? null : getPackShell(id);

  return (
    <div className={styles.page} style={pack ? packVars(pack) : undefined}>
      <ErrorMessage title={t("notFound.title")} body={t("notFound.body")} />
    </div>
  );
}
