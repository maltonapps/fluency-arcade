import { langText } from "@fluency-arcade/core/game/types";
import type {
  GrammarItem,
  LanguagePack,
} from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";
import { use } from "react";

import { GrammarForm } from "@fluency-arcade/web-ui/components/GrammarForm.tsx";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { FocusStart } from "../duel/ReadyStart";

import c from "./chips.module.css";

/**
 * The grammar point a Learn page chose (#1031), beside or under the ready
 * screen's row: its form and name, and a × that goes back to the player's own
 * settings, putting focus on START as it goes.
 */
export function GrammarChip({
  pack,
  point,
  onClear,
}: {
  pack: LanguagePack;
  point: GrammarItem;
  onClear: () => void;
}) {
  const t = useTranslations();
  const focusStart = use(FocusStart);
  const form = langText(pack.meta.target, point.target);
  const name = langText(pack.meta.base, point.base.toUpperCase());

  return (
    <div className={`${c.chip} ${c.grammar}`}>
      <GrammarForm t={form} className={c.grammarForm} />
      <LangSpan t={name} className={c.grammarName} />
      <Button
        className={c.grammarClear}
        aria-label={t("readyChips.grammarClear", {
          form: point.target,
          name: point.base,
        })}
        onClick={() => {
          focusStart();
          onClear();
        }}
      >
        ×
      </Button>
    </div>
  );
}
