import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { useRouter } from "expo-router";
import { type ComponentRef, useRef } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelArt } from "@/components/ui/PixelArt";
import { WideScroll } from "@/components/WideScroll";
import { AccountCorner } from "@/features/account/AccountCorner";
import { LegalLinks } from "@/features/account/LegalLinks";
import { PageCorner } from "@/features/account/PageCorner";
import { LessonsIcon } from "@/features/lessons/LessonsIcon";
import { StoryHubCard } from "@/features/story/StoryHubCard";
import { DailyCards } from "@/features/training/DailyCards";
import { BookArt } from "@/features/wordbook/BookArt";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { colors } from "@/theme/theme";

import logoBar from "../../../assets/brand/logoBar.png";
import { HalfHubCard } from "./HalfHubCard";
import { HubCard } from "./HubCard";
import { HubPair } from "./HubPair";
import { type DesktopSizes, useHubSizes } from "./useHubSizes";

/** The ARCADE card's 8 × 8 play arrow, the web app's. */
const PLAY_ROWS = [
  "1000",
  "1100",
  "1110",
  "1111",
  "1111",
  "1110",
  "1100",
  "1000",
] as const;

/** A card per area the app has: STORY, ARCADE, DAILY (with TRAINING beside it, `DailyCards`), then LESSONS and WORDBOOK as a pair of half-size cards (#1416, round 79). */
function Cards({ packId, playPx }: { packId: string; playPx: number }) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <>
      <StoryHubCard packId={packId} />
      <HubCard
        icon={<PixelArt rows={PLAY_ROWS} px={playPx} color={colors.ink} />}
        name={t("nav.arcade")}
        edge={colors.accent}
        light
        onPress={() => router.push("/arcade")}
      />
      <DailyCards packId={packId} />
      <HubPair>
        <HalfHubCard
          icon={<LessonsIcon />}
          name={t("lessons.title")}
          edge={colors.player}
          onPress={() => router.push("/study/lessons")}
        />
        <HalfHubCard
          icon={<BookArt px={6} color={colors.player} />}
          name={t("wordbook.title")}
          edge={colors.player}
          onPress={() => router.push("/wordbook")}
        />
      </HubPair>
    </>
  );
}

/** A desktop bar's logo: as on the website it opens the language step, and says so only by its hover and to a screen reader. Each art pixel is a whole number of the screen's. */
function LogoLink({ s }: { s: number }) {
  const t = useTranslations();
  const router = useRouter();
  const px = Math.floor(2 * s) / s;

  return (
    <View role="heading">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("nav.logoAria", { game: GAME_NAME })}
        onPress={() => router.push("/language")}
        style={({ hovered }) => hovered && styles.logoHover}
      >
        <Image
          source={logoBar}
          aria-hidden
          style={{ width: 90 * px, height: 32 * px }}
        />
      </Pressable>
    </View>
  );
}

/** The hub on a desktop, as the website's: the cards side by side, with the arrow keys between them, and room over them for Stik's strip (#1456). */
function WideHub({ packId, sizes }: { packId: string; sizes: DesktopSizes }) {
  const t = useTranslations();
  const cards = useRef<ComponentRef<typeof View>>(null);
  const { wide, rows, strip } = sizes;

  useArrowFocus(cards);

  return (
    <>
      <View style={styles.wideBar}>
        <LogoLink s={wide.s} />
        <View style={styles.corner}>
          <PageCorner />
        </View>
      </View>
      <WideScroll wide={wide} style={styles.wideContent}>
        <View style={{ height: strip }} />
        <View
          ref={cards}
          role="navigation"
          accessibilityLabel={t("nav.areasLabel")}
          style={[styles.cards, rows && styles.cardRows]}
        >
          {/* The website's play arrow is on a grid of 8 pixels, where the other pictures have 7. */}
          <Cards packId={packId} playPx={5.25} />
        </View>
        <LegalLinks />
      </WideScroll>
    </>
  );
}

/**
 * The hub: the game's name, the corner's account menu (round 54, option B:
 * sound, the language step and the account), and the areas' cards. It starts
 * no duel itself.
 */
export function Hub({ packId }: { packId: string }) {
  const sizes = useHubSizes();

  return (
    <Screen>
      {sizes ? (
        <WideHub packId={packId} sizes={sizes} />
      ) : (
        <>
          <View style={styles.topBar}>
            <Image
              source={logoBar}
              accessibilityRole="header"
              accessibilityLabel={GAME_NAME}
              style={styles.logo}
            />
            <AccountCorner />
          </View>
          <ScrollView contentContainerStyle={styles.content}>
            <Cards packId={packId} playPx={6} />
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  // The logo's art is 90 × 32 pixels, drawn at 2 points each.
  logo: { width: 180, height: 64 },
  // At least the screen's height, so the cards have the spare height to share.
  content: {
    flexGrow: 1,
    gap: 22,
    paddingTop: 22,
    paddingRight: 8,
    paddingBottom: 16,
  },
  wideBar: { flexDirection: "row", alignItems: "center", gap: 10 },
  corner: { flex: 1, flexDirection: "row", justifyContent: "flex-end" },
  logoHover: { filter: "brightness(1.15)" },
  // A window too short for the cards at their least scrolls.
  wideContent: {
    gap: 22,
    minHeight: 458,
  },
  // Room for the cards' shadows; at most 520 tall, centred in the height there is.
  cards: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    flexDirection: "row",
    gap: 30,
    maxHeight: 530,
    marginVertical: "auto",
    paddingRight: 10,
    paddingBottom: 10,
  },
  cardRows: {
    flexDirection: "column",
    justifyContent: "center",
    maxHeight: "none",
  },
});
