import { Image, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Sprite } from "@/features/wordbies/Sprite";
import { useReduceMotion } from "@/lib/useReduceMotion";

import cross from "../../../assets/brand/red-pen/cross.png";
import dust from "../../../assets/brand/red-pen/dust.png";
import duster from "../../../assets/brand/red-pen/duster.png";
import ring from "../../../assets/brand/red-pen/ring.png";
import tick from "../../../assets/brand/red-pen/tick.png";

/** The teal tick stamped across a right sentence: the web's `tickIn`, its stroke and then the whole of it, 100 ms apart. */
export function Tick({ art }: { art: number }) {
  const t = useTranslations();
  const still = useReduceMotion();
  const size = { width: 64 * art, height: 52 * art };

  return (
    <View
      accessible
      accessibilityLabel={t("redPen.nothingWrong")}
      pointerEvents="none"
      style={[styles.tick, { marginTop: -22 * art, marginLeft: -32 * art }]}
    >
      <Sprite
        source={tick}
        frame={size}
        sheet={{ ...size, width: 2 * size.width }}
        // Still, it is whole at once.
        order={still ? [1] : [0, 1]}
        ms={200}
        once
        still={still}
      />
    </View>
  );
}

/** The dust's three frames of 140 ms each, then the empty place past its sheet. */
const FALL = [0, 1, 2, 3] as const;
const NO_DUST = [3] as const;

/** Chalk dust falling off the board at a miss, and gone; none with Reduce Motion. Always mounted, so its picture is there when it falls. */
export function Dust({
  missed,
  fxKey,
  art,
}: {
  missed: boolean;
  fxKey: number;
  art: number;
}) {
  const reduceMotion = useReduceMotion();
  const falls = missed && !reduceMotion;

  return (
    <Sprite
      // Afresh for each outcome: the sheet jumps from empty to its first frame.
      key={`${String(fxKey)}-${String(falls)}`}
      source={dust}
      frame={{ width: 48 * art, height: 32 * art }}
      sheet={{ width: 144 * art, height: 32 * art }}
      order={falls ? FALL : NO_DUST}
      ms={560}
      once
      still={!falls}
      style={[styles.dust, { bottom: -10 * art, marginLeft: -24 * art }]}
    />
  );
}

/** The pictures an outcome or a new sentence shows, loaded with the board and never seen, so none comes in late. */
export function FxSprites({ art }: { art: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.unseen}
    >
      <Image
        source={ring}
        fadeDuration={0}
        style={{ width: 15 * art, height: 15 * art }}
      />
      <Image
        source={cross}
        fadeDuration={0}
        style={{ width: 11 * art, height: 11 * art }}
      />
      <Image
        source={duster}
        fadeDuration={0}
        style={{ width: 14 * art, height: 8 * art }}
      />
      <Image
        source={tick}
        fadeDuration={0}
        style={{ width: 128 * art, height: 52 * art }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  tick: { position: "absolute", top: "50%", left: "50%" },
  dust: { position: "absolute", left: "50%" },
  unseen: { position: "absolute", top: 0, left: 0, opacity: 0 },
});
