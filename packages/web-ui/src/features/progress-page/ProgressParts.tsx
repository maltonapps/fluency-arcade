import type { ShownBreakdown } from "@fluency-arcade/core/features/progress-page/breakdown";
import type { OfferedRows } from "@fluency-arcade/core/features/progress-page/offeredRows";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";
import type { PackShell } from "@fluency-arcade/core/packs/types";
import { type ReactNode, Suspense } from "react";

import { BreakdownTable } from "./BreakdownTable.tsx";
import { FindingsSkeleton } from "./FindingsSkeleton.tsx";
import { LockedBreakdown } from "./LockedBreakdown.tsx";
import type { ProgressSite } from "./progressSite.ts";
import {
  BreakdownSkeleton,
  CardsSkeleton,
  FiguresSkeleton,
  LanesSkeleton,
} from "./ProgressSkeleton.tsx";

/** What the address and the account make of the page, the same for each of its parts. */
export interface ProgressView {
  site: ProgressSite;
  window: ProgressWindow;
  by: ShownBreakdown;
  pack: PackShell;
  /** TOPIC's and GRAMMAR's rows, only where the pack offers them. */
  offered: OfferedRows;
  /** Whether a free account sees the premium stats locked (#1435). */
  locked: boolean;
}

/**
 * The Progress page's parts in their places, each behind its skeleton until
 * its read arrives: `figures`, then `findings` (#1414) with the `lanes` and
 * the breakdown's `cards` that follow them.
 */
export function ProgressParts({
  view,
  figures,
  findings,
  lanes,
  cards,
}: {
  view: ProgressView;
  /** Each suspends while its read is on its way. */
  figures: ReactNode;
  findings: ReactNode;
  lanes: ReactNode;
  /** Not shown to a free account, whose breakdown is locked. */
  cards: ReactNode;
}) {
  const { locked, ...shown } = view;
  const { site, window, by, pack, offered } = shown;
  const lanesSkeleton = (
    <LanesSkeleton site={site} window={window} locked={locked} />
  );

  return (
    <>
      {/* A new window shows its skeleton, not the last window's charts. */}
      <Suspense
        key={`figures:${window}`}
        fallback={
          <FiguresSkeleton
            site={site}
            language={pack.meta.target.name}
            pack={pack}
            window={window}
            by={by}
            locked={locked}
          />
        }
      >
        {figures}
      </Suspense>
      {/*
        The findings and what follows them, shown together: an account with
        no findings has no cards, and nothing already read moves up into
        their place. No key: the findings are the same in every window, and
        stay; a new window's skeletons wait for their read.
      */}
      <Suspense
        fallback={
          <>
            <FindingsSkeleton site={site} locked={locked} />
            {lanesSkeleton}
            {locked ? (
              <LockedBreakdown site={site} pack={pack} />
            ) : (
              <BreakdownSkeleton {...shown} />
            )}
          </>
        }
      >
        {findings}
        <Suspense key={`lanes:${window}`} fallback={lanesSkeleton}>
          {lanes}
        </Suspense>
        {/* Locked, there is nothing to read. */}
        {locked ? (
          <LockedBreakdown site={site} pack={pack} />
        ) : (
          <BreakdownTable site={site} window={window} by={by} offered={offered}>
            {/* A new breakdown or window shows the cards' skeleton, each closed; the switch and the charts stay. */}
            <Suspense
              key={`cards:${window}:${by}`}
              fallback={<CardsSkeleton {...shown} />}
            >
              {cards}
            </Suspense>
          </BreakdownTable>
        )}
      </Suspense>
    </>
  );
}
