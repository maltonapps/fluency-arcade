import { gameKey } from "@fluency-arcade/core/features/wordbook/speedLanes";
import { gameWayText } from "@fluency-arcade/core/features/wordbook/wayText";
import type { WordbookDetail } from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { LockedPress } from "@/features/premium/LockedPress";
import { lockedStyles } from "@/features/premium/lockedStyles";
import { LockIcon } from "@/features/premium/LockIcon";

import { byGameStyles as b } from "./byGameStyles";

/** BY GAME for a free account (the web's `LockedByGame`): each game by name beside a lock, over a block where its chart goes. */
export function LockedByGame({
  pack,
  games,
}: {
  pack: LanguagePack;
  /** At least one game. */
  games: NonNullable<WordbookDetail["locked"]>["games"];
}) {
  const t = useTranslations();

  return (
    <View style={b.byGame}>
      <Text accessibilityRole="header" style={b.head}>
        {t("wordbook.card.byGame")}
      </Text>
      {games.map((g) => {
        const name = gameWayText(t, pack.meta, g);

        return (
          <LockedPress key={gameKey(g)} name={name} style={b.game}>
            <View style={b.top}>
              <Text style={[b.way, styles.way]}>{name}</Text>
              <LockIcon />
            </View>
            <View style={[lockedStyles.ghost, styles.chart]} />
          </LockedPress>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  way: { flex: 1 },
  chart: { width: "70%" },
});
