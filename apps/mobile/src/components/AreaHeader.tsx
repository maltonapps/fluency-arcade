import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import { type Href, useRouter } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { PageBack } from "@/components/PageBack";
import { PageCorner } from "@/features/account/PageCorner";
import { SoundButton } from "@/features/sound/SoundButton";
import { goBack } from "@/lib/goBack";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { BORDER, colors, fonts, pixelShadow } from "@/theme/theme";

/** The most the device's font size grows a title in the bar: up to 1.5 times text the longest beside the sound button (S'ENTRAÎNER) keeps one line on a 320dp phone; at twice, its letter spacing, which isn't capped, breaks it onto a second. */
const BAR_TITLE_MAX_SCALE = 1.2;

/** The most letters a title has in the bar on a phone; a longer one takes its own row. */
const BAR_TITLE_MAX = 16;

/** Narrower than this, a title in the bar is set smaller, as the web's. */
const NARROW_WIDTH = 360;

/** The title on its strip, in the bar; `large` at the website's desktop size. */
export function BarTitle({
  title,
  strip,
  shadow = colors.shadow,
  large,
}: {
  title: string;
  strip: string;
  shadow?: string;
  large: boolean;
}) {
  const narrow = useScreenSize().width < NARROW_WIDTH;
  const wide = useWide();
  // On a narrow window the website's strip stays this size at every step.
  const px = wide && !large ? 1 / wide.s : null;

  return (
    <View
      style={[
        styles.barTitle,
        large && styles.largeTitle,
        px !== null && {
          alignSelf: "center",
          // Whole, on one line: what is beside it gives way.
          flexShrink: 0,
          minHeight: 44 * px,
          paddingHorizontal: 14 * px,
        },
        {
          backgroundColor: strip,
          boxShadow: pixelShadow(large ? 6 : 5 * (px ?? 1), shadow),
        },
      ]}
    >
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={BAR_TITLE_MAX_SCALE}
        style={[
          styles.barTitleText,
          narrow && styles.barTitleNarrow,
          large && styles.largeTitleText,
          px !== null && { fontSize: 16 * px, letterSpacing: 3 * px },
        ]}
      >
        {title}
      </Text>
    </View>
  );
}

/**
 * An area's top: BACK, the area's title on a strip in its colour (`strip`),
 * with its shadow (`shadow`, black by default), and the sound button, in one
 * bar (round 77). `ownRow` is the exception, for names too long for the bar
 * (a lesson's topic, a scene's name, a flashcard session's deck): the strip
 * takes a full-width row under it, as the web's `.titleOwnRow`; so does a
 * title too long in its language. BACK goes to the screen the player came
 * from, or to `back` (the hub by default) when the app opened straight onto
 * this one, unless `onBack` says otherwise (a flashcard session's BACK, to
 * the shelf). `backLabel` is what BACK is read out as. `status` sits beside
 * the sound button (the session's card count). The Wordbook's screens have
 * no sound button (`sound`). On a desktop layout it is the website's top bar,
 * with the sound button and the account button in its corner; a lesson's and
 * a flashcard session's have the sound button alone (`account`), and so has
 * the daily's, whose Escape waits for its quiz's end (`escape`).
 */
export function AreaHeader({
  title,
  strip,
  shadow = colors.shadow,
  ownRow = false,
  back = "/",
  onBack,
  backLabel,
  status,
  sound = true,
  account = true,
  escape,
}: {
  title: string;
  strip: string;
  shadow?: string;
  ownRow?: boolean;
  back?: Href;
  onBack?: () => void;
  backLabel?: string;
  status?: ReactNode;
  sound?: boolean;
  account?: boolean;
  escape?: boolean;
}) {
  const router = useRouter();
  const wide = useWide();
  // A desktop's bar has room for any title, at the website's size.
  const large = wide !== null && !wide.shortBar;
  const inBar = large || (!ownRow && graphemes(title).length <= BAR_TITLE_MAX);

  return (
    <View>
      <View style={[styles.bar, wide && styles.wideBar]}>
        <PageBack
          label={backLabel}
          escape={escape}
          onPress={onBack ?? (() => goBack(router, back))}
          style={styles.back}
        />
        {inBar && (
          <BarTitle title={title} strip={strip} shadow={shadow} large={large} />
        )}
        <View style={[styles.side, wide && account && styles.wideSide]}>
          {status}
          {wide && account ? <PageCorner /> : sound && <SoundButton />}
        </View>
      </View>
      {!inBar && (
        <Text
          accessibilityRole="header"
          style={[
            styles.title,
            {
              backgroundColor: strip,
              borderColor: strip,
              boxShadow: pixelShadow(6, shadow),
            },
          ]}
        >
          {title}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    gap: 10,
    // In line with the title strip's right edge, clear of its shadow.
    marginRight: 8,
  },
  // One width at every font size, so large text leaves the title its room.
  back: { width: 44, paddingHorizontal: 0 },
  wideBar: { marginRight: 0 },
  side: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginLeft: "auto",
  },
  // A long account name is cut short before the title is; a bar without one leaves the title what the rest doesn't take.
  wideSide: { flex: 1, justifyContent: "flex-end", minWidth: 0 },
  barTitle: {
    flexShrink: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 14,
  },
  barTitleText: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 3,
    color: colors.ink,
  },
  barTitleNarrow: { fontSize: 14, letterSpacing: 1 },
  largeTitle: { paddingHorizontal: 22 },
  largeTitleText: { fontSize: 20, letterSpacing: 4 },
  title: {
    marginTop: 14,
    // Room for the strip's shadow.
    marginRight: 8,
    paddingVertical: 8,
    fontFamily: fonts.pixelBold,
    fontSize: 18,
    letterSpacing: 5,
    color: colors.ink,
    textAlign: "center",
    borderWidth: BORDER,
  },
});
