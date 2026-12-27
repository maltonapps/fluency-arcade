import { CROWN_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import { useTranslations } from "use-intl";

import { MenuRow } from "@/features/account/MenuRows";

import { PremiumPicture } from "./PremiumPicture";

/** PREMIUM: the premium screen, for accounts with it and without. */
export function PremiumRow({ onPress }: { onPress: () => void }) {
  const t = useTranslations();

  return (
    <MenuRow
      mark={<PremiumPicture rows={CROWN_ART} width={18} />}
      name={t("premium.title")}
      onPress={onPress}
    />
  );
}
