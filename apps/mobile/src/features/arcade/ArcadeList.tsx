import { loadPack } from "@fluency-arcade/core/packs/index";
import { usePrefetchQuery, useQuery } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import { Suspense, use } from "react";
import { PixelRatio, ScrollView, StyleSheet } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { bestQuery } from "@/features/duel/accountSaves";
import { useSpeaks } from "@/game/minigames/listening/useDeviceVoices";
import {
  APP_ARCADE_GAMES,
  type AppArcadeGame,
  arcadeCardOff,
} from "@/game/minigames/mobileMinigames";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors } from "@/theme/theme";

import { arcadeBookQuery } from "./arcadeBook";
import { ArcadeCard } from "./ArcadeCard";
import { arcadeRoute } from "./arcadeCards";
import { TILE, type TileSizes, tileSizes } from "./tileSizes";

/** Room round the tiles for what lies outside them: their shadows and the headphones badges. */
const OVERHANG = 8;

/**
 * The ARCADE list (#823; as tiles #1331, round 76, A with the last row
 * centred): one tile per game the app has, as equals, two across on a phone
 * and three on a tablet, each opening its ready screen, where its settings
 * are. Dance-off and Ticket office without a voice for the language stay,
 * dimmed. The Wordbook the games deal from is asked for as the list opens,
 * so it is usually there before a game is (#1425).
 */
export function ArcadeList({ packId }: { packId: string }) {
  const t = useTranslations();
  const { width, fontScale } = useScreenSize();
  const sizes = tileSizes({ width, scale: PixelRatio.get(), fontScale });

  usePrefetchQuery(arcadeBookQuery(packId));

  return (
    <Screen>
      <AreaHeader title={t("nav.arcade")} strip={colors.accent} />
      <ScrollView
        accessibilityLabel={t("arcadePage.listLabel")}
        style={styles.scroll}
        contentContainerStyle={styles.tiles}
      >
        <Suspense
          fallback={APP_ARCADE_GAMES.map((game) => (
            <ArcadeCard key={game} game={game} note={null} sizes={sizes} />
          ))}
        >
          <Cards packId={packId} sizes={sizes} />
        </Suspense>
      </ScrollView>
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

  return APP_ARCADE_GAMES.map((game) => {
    const off = arcadeCardOff(game, pack, speaks);

    return (
      <Card
        key={game}
        game={game}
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
  packId,
  note,
  sizes,
  onPress,
}: {
  game: AppArcadeGame;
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
  // A last row that isn't full is centred.
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: TILE.gap,
    padding: OVERHANG,
    paddingBottom: 20,
  },
});
