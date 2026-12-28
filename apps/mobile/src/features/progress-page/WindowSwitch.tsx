import {
  type ProgressWindow,
  WINDOWS,
} from "@fluency-arcade/core/features/progress-page/progressSeries";
import { useRouter } from "expo-router";
import { useTranslations } from "use-intl";

import { Tabs } from "./Tabs";

/**
 * The window switch (board Pg53D): 4 WEEKS, 3 MONTHS, ALL TIME, each
 * setting the screen's `window` route param, so the screen keeps it. While
 * they are locked, 3 MONTHS and ALL TIME open the premium screen.
 */
export function WindowSwitch({
  window,
  locked,
}: {
  window: ProgressWindow;
  locked: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();

  return (
    <Tabs
      label={t("progressPage.windowLabel")}
      options={WINDOWS.map((w) => ({
        value: w,
        label: t(`progressPage.windows.${w}`),
        locked: locked && w !== "4w",
      }))}
      selected={window}
      onSelect={(w) => router.setParams({ window: w })}
    />
  );
}
