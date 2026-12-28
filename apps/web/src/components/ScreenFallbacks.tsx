import { premiumOnSale } from "@fluency-arcade/server/features/premium/data/premium";
import type { ReactNode } from "react";

import { CoachBubble } from "../features/coach/CoachBubble";
import { DailyCardFrame } from "../features/daily/DailyCard";
import { AreaBar, type BarScreen } from "../features/hub/AreaBar";
import { HubCards } from "../features/hub/HubCards";
import { LegalLinks } from "../features/legal/LegalLinks";
import { TrainingCardFrame } from "../features/training/TrainingCard";
import { Brand } from "./Brand";
import { TopBar } from "./TopBar";

import c from "../features/coach/coach.module.css";
import styles from "../features/duel/game.module.css";
import n from "./nav.module.css";

import "server-only";

/*
 * What a page shows in its static shell while its Suspense hole reads the
 * chosen pack: the parts of the screen that don't depend on the pack, in the
 * same frames, so the screen fills in without anything moving. Only a
 * refresh, or a page in development, shows them: a client navigation gets
 * the screen prefetched with the pack.
 */

/** `/`'s fallback: the hub with its top bar, Stik waiting, the area cards and the daily card waiting for its line, and the legal links; no account yet. */
export function HubFallback() {
  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div className={n.screen}>
        <TopBar lead={<Brand place="topBar" />} />
        <CoachBubble line={null} className={`${c.strip} ${c.hub}`} />
        <HubCards
          daily={<DailyCardFrame />}
          training={premiumOnSale() && <TrainingCardFrame />}
        />
        <LegalLinks />
      </div>
    </div>
  );
}

/**
 * An area screen's fallback: its top bar (BACK, the title strip, the sound
 * button) over its frame, empty or holding `children` (the screen's own
 * skeleton). A story mode scene's pages pass `scene`: their strip waits
 * empty for the scene's name, never naming STORY first, and BACK waits
 * inert, as where it goes depends on the scene. The premium screen's BACK waits
 * inert too: only the address says which page opened it.
 */
export function AreaFallback({
  screen,
  scene = false,
  status,
  children,
}: {
  screen: BarScreen;
  scene?: boolean;
  /** The bar's links before the corner, as the loaded screen has them (study mode's Anki export). */
  status?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={`${styles.page} ${n.menuScale}`}>
      <div
        className={`${n.screen} ${
          screen === "wordbook" ||
          screen === "progress" ||
          screen === "wordStats" ||
          screen === "premium"
            ? n.wordbookFrame
            : ""
        }`}
      >
        <AreaBar
          screen={screen}
          scene={scene ? { name: "\u00a0", back: null } : undefined}
          back={screen === "premium" ? null : undefined}
          status={status}
        />
        {children}
      </div>
    </div>
  );
}
