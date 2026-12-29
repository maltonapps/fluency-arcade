import { useWindowDimensions } from "react-native";
import { useTranslations } from "use-intl";

import { useWide } from "@/lib/WideScreen";
import type { Wide } from "@/lib/wideSize";

import { type HubSizes, hubSizes } from "./hubSizes";

/** The hub's sizes, the window's, and whether its cards are in rows (a tablet held upright). */
export type DesktopSizes = HubSizes & { wide: Wide; rows: boolean };

/** The hub's desktop sizes for the window now; null on a phone. */
export function useHubSizes(): DesktopSizes | null {
  const t = useTranslations();
  const { width, height } = useWindowDimensions();
  const wide = useWide();

  return (
    wide && {
      ...hubSizes({
        width,
        height,
        wide,
        names: [
          t("nav.story"),
          t("nav.arcade"),
          t("daily.tag"),
          t("training.title"),
          t("lessons.title"),
          t("wordbook.title"),
        ],
      }),
      wide,
      rows: wide.upright,
    }
  );
}
