import type { DailyItem } from "@fluency-arcade/core/features/daily/dailySet";
import {
  langText,
  mainMeaning,
  targetText,
} from "@fluency-arcade/core/game/types";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import {
  LangSpan,
  wordBreakStyle,
} from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import l from "./dailyLearn.module.css";

/**
 * One of today's items on the learn screen: its speaker (only where it can
 * be said), the target with its main meaning under it, and its PHRASE or
 * WORD tag. The row being said is lit.
 */
export function DailyItemRow({
  item,
  pack,
  saying,
  onSay,
}: {
  item: DailyItem;
  pack: PackShell;
  saying: boolean;
  /** Says the item; absent until a voice for the pack's language is known. */
  onSay?: () => void;
}) {
  const t = useTranslations();
  const { target, base } = pack.meta;
  const said = targetText(target, item);

  return (
    <li className={`${l.row} ${saying ? l.rowSaying : ""}`}>
      {onSay && (
        <Button
          variant="icon"
          className={l.speaker}
          aria-label={t("daily.learn.sayAria", { text: item.target })}
          aria-pressed={saying}
          onClick={onSay}
        >
          <SpeakerIcon on className={l.speakerIcon} />
        </Button>
      )}
      <span className={l.words}>
        <LangSpan t={said} className={l.target} style={wordBreakStyle(said)} />
        <LangSpan t={langText(base, mainMeaning(item))} className={l.meaning} />
      </span>
      <span className={l.tag}>{t(`daily.kind.${item.kind}`)}</span>
    </li>
  );
}
