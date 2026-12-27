import type { ReactNode } from "react";

import { MenuScreen } from "../../components/MenuScreen";
import { MenuAccountCorner } from "../account/AccountCorner";
import { AreaBar, type BarScreen } from "./AreaBar";

import n from "../../components/nav.module.css";

/**
 * A screen under the shared top bar that plays no solo duel (the
 * Wordbook, the account page): the top bar over `children`, whose
 * client parts read the pack and the account with `useMenuScreen`. The
 * Wordbook's frame, and its Progress page's, is narrower on a desktop.
 */
export function AreaScreen({
  screen,
  back,
  children,
}: {
  screen: BarScreen;
  /** Where BACK goes instead of the screen's own place (`AreaBar`). */
  back?: string;
  children: ReactNode;
}) {
  return (
    <MenuScreen
      frameClassName={
        screen === "wordbook" ||
        screen === "progress" ||
        screen === "wordStats" ||
        screen === "premium"
          ? n.wordbookFrame
          : undefined
      }
    >
      <AreaBar screen={screen} back={back} account={<MenuAccountCorner />} />
      {children}
    </MenuScreen>
  );
}
