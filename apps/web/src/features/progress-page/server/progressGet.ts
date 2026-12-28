import {
  type Breakdown,
  type BreakdownRow,
  BREAKDOWNS,
} from "@fluency-arcade/core/features/progress-page/breakdown";
import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import {
  readBy,
  readWindow,
} from "@fluency-arcade/core/features/progress-page/progressParams";
import type { ProgressWindow } from "@fluency-arcade/core/features/progress-page/progressSeries";

import { lockProgress } from "../../premium/server/lockedStats.ts";

/** The app keeps its progress with TanStack Query; no other cache may keep an account's progress. */
const PRIVATE = { "Cache-Control": "private, no-store" };

type Params = Record<string, string>;

/**
 * A GET of the signed-in account's progress in the route's pack: 401 for a
 * guest (ADR 0008), 404 when `read` doesn't know the pack, else its answer.
 */
function accountGet<T>(
  currentUserId: (request: Request) => Promise<string | null>,
  read: (userId: string, packId: unknown, params: Params) => Promise<T | null>,
) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const answer = await read(
      userId,
      packId,
      Object.fromEntries(new URL(request.url).searchParams),
    );

    return answer
      ? Response.json(answer, { headers: PRIVATE })
      : new Response(null, { status: 404, headers: PRIVATE });
  };
}

/**
 * The progress route's GET, for the mobile app's Progress page (#606): the
 * account's charts and coverage in the pack, over the window `?window=`
 * names (4 WEEKS when missing or unknown), as the web's page reads them.
 * The session and the read are passed in so it can be tested without a
 * database (`route.ts` passes the real ones).
 */
export const progressGet = (deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Whether the account's premium stats are locked in the pack (#1435). */
  readStatsLock: (userId: string, packId: unknown) => Promise<boolean>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readAppProgress: (
    userId: string,
    packId: unknown,
    window: ProgressWindow,
  ) => Promise<Progress | null>;
}) =>
  accountGet(deps.currentUserId, async (userId, packId, params) => {
    const window = readWindow(params);
    const [progress, locked] = await Promise.all([
      deps.readAppProgress(userId, packId, window),
      deps.readStatsLock(userId, packId),
    ]);

    return progress && locked ? lockProgress(progress, window) : progress;
  });

/**
 * The breakdown route's GET, for the mobile app's BREAKDOWN (#1055): the
 * account's rows in the pack for the breakdown `?by=` names (GAME when
 * missing or unknown: app builds already installed ask for GAME or name
 * none, #604) over the window `?window=` names, as the web's
 * table reads them (`readBreakdown`). While they are locked it sends no
 * rows, which the app reads as never played; that they are locked, the
 * progress route says.
 */
export const breakdownGet = (deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Whether the account's premium stats are locked in the pack (#1435). */
  readStatsLock: (userId: string, packId: unknown) => Promise<boolean>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readAppBreakdown: (
    userId: string,
    packId: unknown,
    window: ProgressWindow,
    by: Breakdown,
  ) => Promise<BreakdownRow[] | null>;
}) =>
  accountGet(deps.currentUserId, async (userId, packId, params) =>
    (await deps.readStatsLock(userId, packId))
      ? []
      : deps.readAppBreakdown(
          userId,
          packId,
          readWindow(params),
          readBy(params, BREAKDOWNS, "game"),
        ),
  );
