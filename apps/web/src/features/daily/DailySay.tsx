"use client";

import type { Round } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent, useState } from "react";

import { SpeakerIcon } from "@fluency-arcade/web-ui/components/icons/SpeakerIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useChosenPack } from "../language/ChosenPack";
import { useSpeech } from "../sound/useSpeech";

import q from "./dailyQuiz.module.css";

/**
 * A daily quiz round's tag, PHRASE or WORD, over its prompt (board Dl60A*,
 * QUIZ). Only the daily challenge's rounds have one.
 */
export function ItemKindTag({
  kind,
}: {
  kind: NonNullable<Round["itemKind"]>;
}) {
  const t = useTranslations();

  return <span className={q.kindTag}>{t(`daily.kind.${kind}`)}</span>;
}

/**
 * The speaker beside a daily quiz round's prompt: says it again with
 * Listening's voices. The round is never said by itself, and the button
 * shows only once a voice for the pack's language is known.
 */
export function DailySay({ prompt }: { prompt: Round["prompt"] }) {
  const t = useTranslations();
  const { meta } = useChosenPack();
  const speech = useSpeech(meta.target.code);
  const [speaking, setSpeaking] = useState(false);
  const stop = useEffectEvent(() => speech.stop());

  // A new round, or the end of the duel, cuts the saying off.
  useEffect(() => () => stop(), [prompt.text]);

  if (!speech.canSay) {
    return null;
  }

  return (
    <Button
      variant="icon"
      className={`${q.say} ${speaking ? q.saying : ""}`}
      aria-label={t("daily.hearAgain")}
      onClick={() => {
        setSpeaking(true);
        speech.say(prompt.text, () => setSpeaking(false));
      }}
    >
      <SpeakerIcon on className={q.sayIcon} />
    </Button>
  );
}
