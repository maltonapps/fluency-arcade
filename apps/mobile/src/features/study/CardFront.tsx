import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import type { LanguageInfo } from "@fluency-arcade/core/packs/types";
import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LangText } from "@/components/LangText";
import { PixelButton } from "@/components/ui/PixelButton";
import { onePress } from "@/lib/onePress";
import { useFirstFocus } from "@/lib/useFirstFocus";
import { useKey } from "@/lib/useKey";
import { useKeysShown } from "@/lib/useKeysShown";
import { useWide } from "@/lib/WideScreen";

import { CardStage, useWideCard } from "./CardStage";
import { cardStyles, wideCardStyles } from "./cardStyles";
import { RatingsRoom } from "./Ratings";

/** A prompt this long or longer shows smaller, so a base meaning fits the card. */
const LONG_PROMPT = 8;

/** A card's front: its prompt's language and study set in the corners, the prompt, and FLIP. */
export function CardFront({
  lang,
  prompt,
  setName,
  onFlip,
}: {
  lang: LanguageInfo;
  prompt: LangTextValue;
  setName: string;
  onFlip: () => void;
}) {
  const t = useTranslations();
  const size = useWideCard();
  const wide = size !== null;
  const keyed = useWide() !== null;
  const first = useFirstFocus(keyed);
  const long = prompt.text.length >= LONG_PROMPT;
  // The last card's rating was in FLIP's place: a double-click there doesn't flip this one too.
  const flip = onePress(onFlip);

  useKey(" ", onFlip, keyed);
  useKey("Enter", onFlip, keyed);

  return (
    <CardStage>
      <Pressable
        ref={first}
        accessibilityRole="button"
        accessibilityLabel={t("study.flipAria", { prompt: prompt.text })}
        onPress={flip}
        style={[
          cardStyles.card,
          cardStyles.front,
          wide && [wideCardStyles.card, wideCardStyles.front, size],
        ]}
      >
        <View style={[cardStyles.corners, wide && wideCardStyles.corners]}>
          <Text style={[cardStyles.corner, wide && wideCardStyles.cornerText]}>
            {lang.name.toUpperCase()}
          </Text>
          <Text style={[cardStyles.corner, wide && wideCardStyles.cornerText]}>
            {setName}
          </Text>
        </View>
        <View
          style={[
            cardStyles.middle,
            wide ? wideCardStyles.middle : cardStyles.fill,
          ]}
        >
          <LangText
            t={prompt}
            style={[
              cardStyles.prompt,
              long && cardStyles.promptLong,
              wide && [
                wideCardStyles.prompt,
                long && wideCardStyles.promptLong,
              ],
            ]}
          />
        </View>
      </Pressable>
      {/* Only as wide as its word on a phone, centred in the ratings' height (#1306). */}
      <RatingsRoom>
        <PixelButton
          label={t("study.flip")}
          icon={wide ? <SpaceTag /> : undefined}
          onPress={flip}
          style={wide && wideCardStyles.flip}
          labelStyle={wide && wideCardStyles.flipLabel}
        />
      </RatingsRoom>
    </CardStage>
  );
}

/** FLIP's key, in its label, where keys are shown. */
function SpaceTag() {
  const t = useTranslations();

  return (
    useKeysShown() && (
      <View aria-hidden style={wideCardStyles.key}>
        <Text style={wideCardStyles.keyName}>{t("study.space")}</Text>
      </View>
    )
  );
}
