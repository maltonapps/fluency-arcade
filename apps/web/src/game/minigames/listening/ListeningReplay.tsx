"use client";

import type { LangText } from "@fluency-arcade/core/game/types";
import { useTranslations } from "next-intl";
import { useEffect, useEffectEvent } from "react";

import { wordBreakStyle } from "@fluency-arcade/web-ui/components/LangSpan.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { ListenIcon } from "../../../components/icons/ListenIcon";
import { SlowerIcon } from "./SlowerIcon";

import styles from "./danceOff.module.css";

/**
 * When S says it slower: never (in a language typed in Latin letters S
 * starts words, so there only the SLOWER button does), while the answer box
 * is empty (where the answer has a keyboard of its own), or always (an
 * answer in digits, Ticket office's).
 */
type SlowerKey = "never" | "whileEmpty" | "always";

/**
 * While the answer box is empty, Space says it again and S says it slower
 * (as `slowerKey` allows), and neither is typed.
 */
export function useReplayKeys(
  live: boolean,
  say: () => void,
  saySlower: () => void,
  slowerKey: SlowerKey,
) {
  const sayFromEffect = useEffectEvent(say);
  const slowerFromEffect = useEffectEvent(saySlower);

  useEffect(() => {
    if (!live) {
      return;
    }

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      const slower = slowerKey !== "never" && (e.key === "s" || e.key === "S");
      // Once something is typed, Space and S are part of the answer; S never is of digits.
      const typed =
        e.target instanceof HTMLInputElement && e.target.value !== "";

      if (typed && !(slower && slowerKey === "always")) {
        return;
      }

      if (e.key !== " " && !slower) {
        return;
      }

      e.preventDefault();

      if (!e.repeat) {
        if (slower) {
          slowerFromEffect();
        } else {
          sayFromEffect();
        }
      }
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [live, slowerKey]);
}

/**
 * REPLAY, which says it again (yellow while Boom calls), beside SLOWER,
 * which says it again slower: icons, named for screen readers (#1305). At
 * HARD (`saidOnce`, #1250) both stay in place, greyed, and do nothing. With no voice for the language, the prompt
 * is written in their place, so the round can still be played.
 */
export function ListeningReplay({
  prompt,
  speaking,
  voiceless,
  live,
  saidOnce = false,
  say,
  saySlower,
}: {
  prompt: LangText;
  speaking: boolean;
  voiceless: boolean;
  live: boolean;
  saidOnce?: boolean;
  say: () => void;
  saySlower: () => void;
}) {
  const t = useTranslations();
  const canSay = live && !voiceless && !saidOnce;
  const greyed = saidOnce ? styles.saidOnce : "";

  if (voiceless) {
    return (
      <Button
        silent
        className={`${styles.replay} ${styles.voiceless}`}
        aria-disabled
      >
        <span
          className={styles.writtenPrompt}
          lang={prompt.lang}
          dir={prompt.dir}
          style={wordBreakStyle(prompt)}
        >
          {prompt.text}
        </span>
      </Button>
    );
  }

  return (
    <>
      <Button
        silent
        className={`${styles.replay} ${speaking && !saidOnce ? styles.saying : ""} ${greyed}`}
        aria-label={t("listening.replayAria")}
        aria-disabled={!canSay}
        // A click keeps the answer box focused, so the player types straight on.
        onMouseDown={(e) => e.preventDefault()}
        onClick={canSay ? say : undefined}
      >
        <ListenIcon saying={speaking} className={styles.speaker} />
      </Button>
      <Button
        silent
        className={`${styles.slower} ${greyed}`}
        aria-label={t("listening.slowerAria")}
        aria-disabled={!canSay}
        onMouseDown={(e) => e.preventDefault()}
        onClick={canSay ? saySlower : undefined}
      >
        <SlowerIcon className={styles.speaker} />
      </Button>
    </>
  );
}
