import { hubDailyStatus } from "@fluency-arcade/core/features/daily/daily";
import type { ReactNode } from "react";

import type { HubData } from "@/features/hub/server/data/hub";

import { MenuScreen } from "../../components/MenuScreen";
import { TopBar } from "../../components/TopBar";
import { MenuAccountCorner } from "../account/AccountCorner";
import { DailyCard } from "../daily/DailyCard";
import { TrainingCard } from "../training/TrainingCard";
import { TrainingMark } from "../training/TrainingMark";
import { HubCards } from "./HubCards";
import { HubCoach } from "./HubCoach";

import n from "../../components/nav.module.css";

/**
 * `/` once a language is chosen: the hub, Stik's coach strip over its cards,
 * and the Privacy, Terms and Credits links under them. `hasDaily`: whether the pack has a daily set today (the DAILY card
 * stays without one, at a streak of 0, so the cards never shift); `hub`: whether an
 * account is signed in, its daily status, its due cards and Stik's tip; all read on the server, so the
 * hub's first render has them. `brand` and `legalLinks` are the server's
 * `Brand` and `LegalLinks`.
 */
export function HubScreen({
  hasDaily,
  hub,
  brand,
  legalLinks,
}: {
  hasDaily: boolean;
  hub: HubData;
  brand: ReactNode;
  legalLinks: ReactNode;
}) {
  return (
    <MenuScreen>
      <TopBar lead={brand} account={<MenuAccountCorner />} />
      <main className={n.hubMain}>
        {/* Keyed by the server render: a hub loaded again plays Stik's
           arrival again, even for the same tip; one the router restores
           from its cache keeps the tip as it was. */}
        <HubCoach key={hub.now} tip={hub.tip} />
        <HubCards
          hub={{ story: hub.story }}
          training={
            hub.training && (
              <TrainingCard
                state={hub.training}
                /* Reads premium, never cached: on any other card it would make the browser load the whole hub again on every way back. */
                mark={hub.training === "ready" && <TrainingMark />}
              />
            )
          }
          daily={
            <DailyCard
              status={hubDailyStatus(hub.daily, hasDaily)}
              serverNow={hub.now}
            />
          }
        />
      </main>
      {legalLinks}
    </MenuScreen>
  );
}
