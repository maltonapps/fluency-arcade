import { coursesFor } from "@fluency-arcade/core/packs/index";
import { useFocusEffect, useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Screen } from "@/components/Screen";
import { PixelButton } from "@/components/ui/PixelButton";
import { authClient } from "@/features/account/authClient";
import { PlayerLangButton } from "@/features/account/PlayerLang";
import { useSettings } from "@/features/settings/SettingsProvider";
import { InterfaceText } from "@/i18n/InterfaceText";
import { goBack } from "@/lib/goBack";
import { useInFlight } from "@/lib/useInFlight";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors, fonts } from "@/theme/theme";

import { LogoRise } from "./LogoRise";
import { LIFT, PackTile } from "./PackTile";
import { usePlayerLang } from "./usePlayerLang";

const COLUMNS = 3;
const GAP = 12;
/** The screen's side padding (`Screen`) on both sides. */
const SIDES = 32;

/**
 * The language step: the first screen until a language is chosen, before
 * sign-in (#1341), and the only place to choose another one (from sign-in
 * or the hub, with `< BACK`). One flag
 * tile per course for the player language, in its words whatever the
 * chosen course's language (ADR 0037); one course is one tile, centred.
 * A signed-in player changes that language here with I SPEAK, in the
 * corner opposite BACK (#1219).
 */
export function LanguageStep({ withBack = false }: { withBack?: boolean }) {
  const lang = usePlayerLang();

  return (
    <InterfaceText lang={lang}>
      <Step
        withBack={withBack}
        courses={coursesFor(lang).map((pack) => pack.id)}
      />
    </InterfaceText>
  );
}

/**
 * The step's screen: the chosen course picked at first if it is one of
 * `courses`, else the first; CONTINUE remembers the picked pack on the
 * device and opens the hub, or sign-in for a signed-out player.
 */
function Step({ withBack, courses }: { withBack: boolean; courses: string[] }) {
  const t = useTranslations();
  const router = useRouter();
  const { packId, choosePack } = useSettings();
  const signedIn = authClient.useSession().data != null;
  // Only the player's own pick is state; until then the chosen pack is
  // picked if it is one of the courses, else the first. A pick from another
  // player language's courses (I SPEAK saved) is dropped.
  const [picked, setPicked] = useState<string | null>(null);
  const kept = picked != null && courses.includes(picked) ? picked : null;
  const value =
    kept ??
    (packId != null && courses.includes(packId) ? packId : courses.at(0));
  const { width } = useScreenSize();
  const tileWidth = Math.floor(
    (width - SIDES - LIFT - GAP * (COLUMNS - 1)) / COLUMNS,
  );

  // One push a press: a double tap would open sign-in twice.
  const opening = useInFlight<true>();

  // Back from sign-in, CONTINUE opens it again.
  useFocusEffect(opening.stop);

  const go = () => {
    if (value == null) {
      return;
    }

    choosePack(value);

    if (signedIn) {
      router.dismissTo("/");
    } else if (opening.start(true)) {
      router.push("/sign-in");
    }
  };

  return (
    <Screen>
      {(withBack || signedIn) && (
        <View style={styles.top}>
          {withBack && (
            <PixelButton
              variant="quiet"
              label="<"
              accessibilityLabel={t("nav.backAria")}
              onPress={() => goBack(router, "/")}
              style={styles.back}
            />
          )}
          {signedIn && <PlayerLangButton style={styles.playerLang} />}
        </View>
      )}
      {/* The tiles scroll on a phone too short for them, CONTINUE always whole under them; one centred group where it all fits. */}
      <View style={styles.step}>
        <ScrollView
          alwaysBounceVertical={false}
          style={styles.scroll}
          contentContainerStyle={styles.choices}
        >
          <LogoRise />
          <Text accessibilityRole="header" style={styles.title}>
            {t("nav.languageHeading")}
          </Text>
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel={t("nav.languagesLabel")}
            style={styles.tiles}
          >
            {courses.map((id) => (
              <PackTile
                key={id}
                id={id}
                width={tileWidth}
                on={id === value}
                onPick={setPicked}
              />
            ))}
          </View>
        </ScrollView>
        <PixelButton
          label={t("nav.continue")}
          disabled={value == null}
          onPress={go}
          style={styles.continue}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row" },
  back: { paddingHorizontal: 12 },
  playerLang: { marginStart: "auto" },
  step: { flex: 1, alignItems: "center", justifyContent: "center" },
  // As tall as its content, or the room there is.
  scroll: { flexGrow: 0, alignSelf: "stretch" },
  choices: {
    alignItems: "center",
    gap: 20,
    // A gap under BACK, and over CONTINUE, when it scrolls.
    paddingTop: 12,
    paddingBottom: 8,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 20,
    letterSpacing: 3,
    color: colors.board,
    textAlign: "center",
  },
  tiles: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
    // Room for the picked tile's shadow.
    paddingRight: LIFT,
    paddingBottom: LIFT,
  },
  continue: { minWidth: 200, marginTop: 20, marginBottom: 12 },
});
