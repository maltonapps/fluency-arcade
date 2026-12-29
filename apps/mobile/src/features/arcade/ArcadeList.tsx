import { loadPack } from "@fluency-arcade/core/packs/index";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { type ComponentRef, Suspense, use, useRef } from "react";
import { PixelRatio, ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { WideScroll } from "@/components/WideScroll";
import { bestQuery } from "@/features/duel/bestScore";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import {
  APP_ARCADE_GAMES,
  type AppArcadeGame,
  arcadeCardOff,
} from "@/game/minigames/mobileMinigames";
import { useArrowFocus } from "@/lib/useArrowFocus";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

import { arcadeBookQuery } from "./arcadeBook";
import { ArcadeCard } from "./ArcadeCard";
import { arcadeRoute } from "./arcadeCards";
import { type TileSizes, tileSizes } from "./tileSizes";

/** Room round the tiles for what lies outside them: their shadows and the headphones badges. */
const OVERHANG = 8;

/** How far a desktop's list reaches up, for its number tags and focus corners. */
const WIDE_ABOVE = 20;

/**
 * The ARCADE list (#823; as tiles #1331, round 76, A with the last row
 * centred): one tile per game the app has, as equals, two across on a phone
 * and three on a tablet, each opening its ready screen, where its settings
 * are. Dance-off and Ticket office without a voice for the language stay,
 * dimmed. The Wordbook the games deal from is asked for as the list opens,
 * so it is usually there before a game is (#1425). On a desktop it is the
 * website's: four across, numbered, with the keys that open them under the
 * list.
 */
export function ArcadeList({ packId }: { packId: string }) {
  const t = useTranslations();
  const { width, fontScale } = useScreenSize();
  const wide = useWide();
  const scale = PixelRatio.get() * (wide?.s ?? 1);
  const sizes = tileSizes({ width, scale, fontScale, wide });
  const tiles = useRef<ComponentRef<typeof View>>(null);

  useArrowFocus(tiles);

  usePrefetchQuery(arcadeBookQuery(packId));

  const list = (
    <View ref={tiles} style={[styles.tiles, { gap: sizes.gap }]}>
      <Suspense
        fallback={APP_ARCADE_GAMES.map((game, i) => (
          <ArcadeCard
            key={game}
            game={game}
            number={i + 1}
            note={null}
            sizes={sizes}
          />
        ))}
      >
        <Cards packId={packId} sizes={sizes} />
      </Suspense>
    </View>
  );

  return (
    <Screen>
      <AreaHeader title={t("nav.arcade")} strip={colors.accent} />
      {wide ? (
        <WideScroll
          wide={wide}
          above={WIDE_ABOVE}
          label={t("arcadePage.listLabel")}
          style={styles.wideList}
        >
          {list}
          {sizes.desktop && (
            <Text style={styles.keys}>
              {t.rich("arcadePage.keys", {
                n: APP_ARCADE_GAMES.length,
                k: (chunks) => <Text style={styles.key}>{chunks}</Text>,
              })}
            </Text>
          )}
        </WideScroll>
      ) : (
        <ScrollView
          accessibilityLabel={t("arcadePage.listLabel")}
          style={styles.scroll}
          contentContainerStyle={styles.list}
        >
          {list}
        </ScrollView>
      )}
    </Screen>
  );
}

/** The tiles, once the pack's words and the device's voices have arrived: they say what it can play. */
function Cards({ packId, sizes }: { packId: string; sizes: TileSizes }) {
  const t = useTranslations();
  const router = useRouter();
  const pack = use(loadPack(packId));
  const speaks = useSpeaks(pack.meta.target.code);
  // One push a press: a double tap would open a game twice, or two games.
  const opening = useInFlight<AppArcadeGame>();

  // Back from a game, a tile opens again.
  useFocusEffect(opening.stop);

  return APP_ARCADE_GAMES.map((game, i) => {
    const off = arcadeCardOff(game, pack, speaks);

    return (
      <Card
        key={game}
        game={game}
        number={i + 1}
        packId={packId}
        note={
          off
            ? t("arcadePage.noVoice", { language: pack.meta.target.name })
            : null
        }
        sizes={sizes}
        onPress={
          off
            ? undefined
            : () => {
                if (opening.start(game)) {
                  router.push(arcadeRoute(game));
                }
              }
        }
      />
    );
  });
}

/** One game's tile, with an account's best in this pack. */
function Card({
  game,
  number,
  packId,
  note,
  sizes,
  onPress,
}: {
  game: AppArcadeGame;
  number: number;
  packId: string;
  note: string | null;
  sizes: TileSizes;
  onPress: (() => void) | undefined;
}) {
  // Wordbies', Red pen's and Road signs' bests are kept under their own ids, the games'.
  const { data: best } = useQuery(bestQuery(packId, game));

  return (
    <ArcadeCard
      game={game}
      number={number}
      best={best}
      note={note}
      sizes={sizes}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  // Clear of the title's shadow, and as much wider than the tiles as they overhang.
  scroll: { marginTop: 12, marginHorizontal: -OVERHANG },
  list: { padding: OVERHANG, paddingBottom: 20 },
  // A last row that isn't full is centred.
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  // The website's spaces: 34 from the bar to the tiles, and 30 from them to the keys.
  wideList: { gap: 30, paddingTop: WIDE_ABOVE + 12 },
  keys: {
    fontFamily: fonts.words,
    fontSize: 16,
    color: colors.line,
    textAlign: "center",
  },
  key: { fontFamily: fonts.pixelBold, letterSpacing: 1, color: colors.accent },
});
