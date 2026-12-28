"use client";

import { SoundToggle } from "@fluency-arcade/web-ui/features/sound/SoundToggle.tsx";

import n from "../../components/nav.module.css";

/** The sound button in this site's bars: size and place come from the bar it sits in (`className`). */
export function SoundButton({ className }: { className: string }) {
  return (
    <SoundToggle
      className={`${n.soundButton} ${className}`}
      iconClass={n.soundIcon}
    />
  );
}
