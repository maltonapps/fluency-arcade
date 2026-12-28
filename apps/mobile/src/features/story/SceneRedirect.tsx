import { Redirect } from "expo-router";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { colors } from "@/theme/theme";

import type { SceneElsewhere } from "./useOpenScene";

/** What a scene's route shows when its scene can't open: the screen it goes to, or STORY's bar, with BACK to the list, until that is known. */
export function SceneRedirect({ to }: { to: SceneElsewhere }) {
  const t = useTranslations();

  if (to) {
    return <Redirect href={to} />;
  }

  return (
    <Screen>
      <AreaHeader title={t("story.title")} strip={colors.rival} back="/story" />
    </Screen>
  );
}
