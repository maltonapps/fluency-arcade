import {
  lineOfPrompt,
  youLineNumber,
  youLines,
} from "@fluency-arcade/core/features/story/scenes";
import { langText } from "@fluency-arcade/core/game/types";
import type { LanguageInfo, Scene } from "@fluency-arcade/core/packs/types";
import { useTranslations } from "next-intl";

import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import l from "./lines.module.css";

/**
 * Over a story round's prompt: the line said before it (the other
 * speaker's), and YOU with the line's number among the YOU lines.
 */
export function StoryLineContext({
  scene,
  promptId,
  target,
}: {
  scene: Scene;
  promptId: string;
  target: LanguageInfo;
}) {
  const t = useTranslations();
  const at = lineOfPrompt(promptId);
  const before = scene.lines.at(at - 1);

  return (
    <div className={l.context}>
      {at > 0 && before && (
        <p className={l.before}>
          <span className={l.label}>
            {t(`story.speakers.${before.speaker}`)} ·{" "}
          </span>
          <LangSpan t={langText(target, before.target)} /> · {before.base}
        </p>
      )}
      <span className={l.speakerRow}>
        <span className={`${l.chip} ${l.you}`}>{t("story.speakers.you")}</span>
        <span className={l.label}>
          {t("story.lineOf", {
            n: youLineNumber(scene, promptId),
            total: youLines(scene).length,
          })}
        </span>
      </span>
    </div>
  );
}
