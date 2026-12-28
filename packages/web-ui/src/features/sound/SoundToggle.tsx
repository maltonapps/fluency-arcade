"use client";

import { useTranslations } from "use-intl";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon.tsx";
import { Button } from "../../components/ui/Button.tsx";
import { setSoundOn } from "./sound.ts";
import { useSoundOn } from "./soundSetting.ts";

/**
 * The sound button: turns sound effects and UI sounds on or off in this
 * browser (ADR 0016). It plays no click of its own: turning sound on beeps.
 * Its name never changes; `aria-pressed` says whether sound is on. A click
 * doesn't take focus, so muting mid-round leaves the cursor in the answer
 * field. Its look comes from the site's own bar.
 */
export function SoundToggle({
  className,
  iconClass,
}: {
  className: string;
  iconClass: string;
}) {
  const t = useTranslations();

  const on = useSoundOn();

  return (
    <Button
      variant="icon"
      className={className}
      aria-label={t("sound.buttonAria")}
      aria-pressed={on}
      title={on ? t("sound.on") : t("sound.off")}
      onMouseDown={(e) => e.preventDefault()}
      silent
      onClick={() => setSoundOn(!on)}
    >
      <SpeakerIcon on={on} className={iconClass} />
    </Button>
  );
}
