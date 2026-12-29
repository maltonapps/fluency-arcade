import type { Premium } from "@fluency-arcade/core/features/premium/premium";
import {
  finishedFeatures,
  PREMIUM_FEATURES,
} from "@fluency-arcade/core/features/premium/premiumFeatures";
import { type Href, Redirect } from "expo-router";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { TextLink } from "@/components/ui/TextLink";
import { unanswered } from "@/features/account/readLimit";
import { colors } from "@/theme/theme";

import { PremiumList } from "./PremiumList";
import { PremiumOffer } from "./PremiumOffer";
import { usePremium } from "./usePremium";
import { usePremiumLayout } from "./usePremiumLayout";
import { YourPlan } from "./YourPlan";

/** Restore purchase, for an account without premium in the phone app (the website has none), and Terms and Privacy, which open the web app's pages. Restore purchase does nothing until buying is built (#1437). */
function PremiumLinks({ restore }: { restore: boolean }) {
  const t = useTranslations();
  const { styles } = usePremiumLayout();

  return (
    <View style={styles.links}>
      {restore && (
        <TextLink
          label={t("premium.restore")}
          onPress={() => undefined}
          labelStyle={styles.link}
        />
      )}
      <TextLink
        label={t("legal.termsLink")}
        path="/terms"
        labelStyle={styles.link}
        hoverStyle={page.linkHover}
      />
      <TextLink
        label={t("legal.privacyLink")}
        path="/privacy"
        labelStyle={styles.link}
        hoverStyle={page.linkHover}
      />
    </View>
  );
}

/** The two boards (the web's `PremiumBoards`): what premium has, and the plans or the account's own. The second stands alone while no feature is finished. */
function PremiumBoards({ premium }: { premium: Premium }) {
  const { styles, beside, wide } = usePremiumLayout();
  const line = wide ?? (beside ? 95 : 105);
  const features = finishedFeatures(PREMIUM_FEATURES);
  const alone = features.length === 0;

  return (
    <ScrollView
      contentContainerStyle={[
        page.page,
        beside && page.beside,
        wide !== null && (beside ? page.wideBeside : page.wideStacked),
      ]}
    >
      {!alone && (
        <PremiumList
          features={features}
          style={[
            // As tall as its lines ask for, and at most the room there is.
            { maxHeight: features.length * line + 20 },
            beside ? page.listBeside : page.list,
          ]}
        />
      )}
      <View
        style={[
          styles.board,
          styles.panel,
          beside && (alone ? page.panelAlone : page.panelBeside),
          wide !== null && beside && page.widePanel,
        ]}
      >
        {premium.premium ? (
          <YourPlan plan={premium.plan} />
        ) : (
          <PremiumOffer trialUsed={premium.trialUsed ?? false} />
        )}
        <PremiumLinks restore={!premium.premium && Platform.OS !== "web"} />
      </View>
    </ScrollView>
  );
}

/**
 * The premium screen (round 80, option A; the web's `/premium`): what premium
 * has and its two plans, or the plan of an account that has it. While premium
 * isn't on sale, or it can't be read, there is no such screen: back to the hub.
 */
export function PremiumPage({
  back,
  onBack,
}: {
  back: Href;
  /** BACK to a page of the website, in place of `back`. */
  onBack?: () => void;
}) {
  const t = useTranslations("premium");
  const { data: premium, isError, isPaused } = usePremium();

  if (premium ? !premium.onSale : unanswered({ isError, isPaused })) {
    return <Redirect href="/" />;
  }

  return (
    <Screen>
      <AreaHeader
        title={t("title")}
        strip={colors.accent}
        back={back}
        onBack={onBack}
      />
      {premium && <PremiumBoards premium={premium} />}
    </Screen>
  );
}

const page = StyleSheet.create({
  linkHover: { color: colors.ink },
  // Room for the boards' shadow.
  page: {
    flexGrow: 1,
    gap: 16,
    paddingTop: 16,
    paddingRight: 8,
    paddingBottom: 8,
  },
  beside: { flexDirection: "row", alignItems: "center", gap: 26 },
  // The website's: as tall as seven lines at most, in the middle of what is left.
  wideBeside: {
    width: "100%",
    maxHeight: 7 * 76 + 28,
    marginVertical: "auto",
    paddingTop: 0,
  },
  // Never more than half of a narrow window.
  widePanel: { maxWidth: "50%" },
  wideStacked: { gap: 24, paddingTop: 0 },
  list: { flexGrow: 1 },
  listBeside: { flex: 1, alignSelf: "stretch" },
  panelBeside: { width: 350, alignSelf: "stretch" },
  panelAlone: { width: 400, marginHorizontal: "auto" },
});
