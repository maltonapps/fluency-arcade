"use client";

import { useTranslations } from "use-intl";

import { SpeakerIcon } from "../../components/icons/SpeakerIcon.tsx";
import { MenuCheckboxItem } from "../../components/ui/Menu.tsx";
import { setSoundOn } from "../sound/sound.ts";
import { useSoundOn } from "../sound/soundSetting.ts";

import a from "./account.module.css";

/**
 * The account menu's SOUND row (round 54, option B): the same setting as the
 * sound button, with an OFF / ON switch that shows which it is. Screen
 * readers hear SOUND, checked or not checked. Only on a phone: from tablet
 * up the sound button sits beside the account, so the row is hidden.
 */
export function SoundMenuRow() {
  const t = useTranslations();

  const on = useSoundOn();

  return (
    <MenuCheckboxItem
      checked={on}
      onCheckedChange={setSoundOn}
      className={`${a.menuRow} ${a.soundRow}`}
    >
      <SpeakerIcon on={on} className={a.soundIcon} />
      <span className={a.menuRowName}>{t("sound.menu")}</span>
      <span className={a.soundSwitch} aria-hidden="true">
        <span className={on ? undefined : a.soundSwitchNow}>
          {t("sound.menuOff")}
        </span>
        <span className={on ? a.soundSwitchNow : undefined}>
          {t("sound.menuOn")}
        </span>
      </span>
    </MenuCheckboxItem>
  );
}
