import type { LangText as LangTextValue } from "@fluency-arcade/core/game/types";
import { Image, StyleSheet, View } from "react-native";

import { LangText } from "@/components/LangText";
import { useScreenSize } from "@/lib/useScreenSize";
import { useTablet } from "@/lib/useTablet";
import { colors, pixelShadow } from "@/theme/theme";

import pin from "../../../assets/brand/red-pen/pin.png";
import { type BoardLayout, NOTE, PEN_COLORS } from "./boardLayout";
import { noteFont } from "./tileRows";

/** The sentence's meaning on cream paper under a red pin; blank before the first sentence. */
export function Note({
  meaning,
  layout,
}: {
  meaning: LangTextValue | null;
  layout: BoardLayout;
}) {
  const tablet = useTablet();
  const { fontScale } = useScreenSize();
  const { art, noteHeight } = layout;
  const font = meaning
    ? noteFont(meaning.text, layout, fontScale) * fontScale
    : 0;

  return (
    <View style={{ marginTop: NOTE.top * art }}>
      <View
        style={[
          styles.note,
          { height: noteHeight },
          tablet && styles.noteTablet,
        ]}
      >
        {meaning && (
          <LangText
            t={meaning}
            allowFontScaling={false}
            style={[styles.meaning, { fontSize: font, lineHeight: font * 1.2 }]}
          />
        )}
      </View>
      <Image
        source={pin}
        fadeDuration={0}
        style={[
          styles.pin,
          { top: -NOTE.top * art, width: 7 * art, height: 8 * art },
          tablet ? styles.pinTablet : { marginLeft: -3.5 * art },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: NOTE.padTop,
    paddingBottom: NOTE.padBottom,
    paddingHorizontal: NOTE.padX,
    backgroundColor: PEN_COLORS.note,
    borderWidth: NOTE.border,
    borderColor: colors.ink,
    boxShadow: pixelShadow(4, PEN_COLORS.tileEdge),
  },
  noteTablet: { alignSelf: "flex-start", minWidth: 260, maxWidth: "70%" },
  meaning: { color: colors.ink, textAlign: "center" },
  pin: { position: "absolute", left: "50%" },
  pinTablet: { left: 30 },
});
