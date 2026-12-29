import { FEATURE_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import {
  finishedFeatures,
  PREMIUM_FEATURES,
} from "@fluency-arcade/core/features/premium/premiumFeatures";
import { getTranslations } from "next-intl/server";

import { PixelPicture } from "@fluency-arcade/web-ui/components/icons/PixelPicture.tsx";

import p from "./premium.module.css";

/** What premium has: a line for each finished feature, or nothing while none is. */
export async function PremiumList() {
  const t = await getTranslations("premium");
  const features = finishedFeatures(PREMIUM_FEATURES);

  if (features.length === 0) {
    return null;
  }

  return (
    <ul className={`${p.board} ${p.list}`} aria-label={t("featuresAria")}>
      {features.map((id) => (
        <li key={id} className={p.feature}>
          <PixelPicture rows={FEATURE_ART[id]} className={p.featureIcon} />
          <div>
            <p className={p.featureName}>{t(`features.${id}.name`)}</p>
            <p className={p.featureBody}>{t(`features.${id}.body`)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
