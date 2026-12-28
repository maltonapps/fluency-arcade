"use client";

import { useTranslations } from "next-intl";
import { useRef } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useFocusIfLost } from "./useFocusIfLost";

import s from "./script.module.css";

/**
 * PRACTISE, under TONES' and MEET's tiles: focused as its step opens, and
 * deaf to the repeat clicks of one press, since AGAIN or the last drill's
 * answers sat where it appears (#1045).
 */
export function PractiseButton({ onPractise }: { onPractise: () => void }) {
  const t = useTranslations();

  const practise = useRef<HTMLButtonElement>(null);

  useFocusIfLost(practise);

  return (
    <Button
      ref={practise}
      variant="primary"
      className={s.practise}
      onClick={(e) => {
        if (e.detail > 1) {
          return;
        }

        onPractise();
      }}
    >
      {t("script.practise")}
    </Button>
  );
}
