import type { StudyDeck } from "@fluency-arcade/core/features/study/studyExercises";
import {
  FOCUS_SETS,
  type FocusSet,
} from "@fluency-arcade/core/features/study/studySets";
import type { StudyShelf } from "@fluency-arcade/core/features/study/studyShelf";
import { z } from "zod";

/** The app keeps the shelf with TanStack Query; no other cache may keep an account's cards. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/** `?deck=`: WEAK SPOTS' linked deck the app asks for (#1213), or none. */
const deckSchema = z.enum(FOCUS_SETS).optional();

/**
 * The study shelf route's GET, for the mobile app (#780): the signed-in
 * account's decks in the pack, the same read as the web's `/study/session`
 * (`loadStudyShelf`), and with `?deck=mixed` or `?deck=slow` (#1213) FOCUS
 * TODAY's linked deck as `focusDeck`, the words the web's `?deck=` link
 * opens on (`readFocusDeck`). The session and the reads are passed in so it
 * can be tested without a database (`src/routes/` passes the real ones). 401
 * for a guest, who studies nothing (ADR 0008), 400 for a deck that isn't
 * one of those, 404 for a pack the read doesn't know.
 */
export function studyShelfGet(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readStudyShelf: (
    userId: string,
    packId: string,
  ) => Promise<StudyShelf | null>;
  /** Null for a pack it doesn't know; it checks the pack. */
  readFocusDeck: (
    userId: string,
    packId: string,
    deck: FocusSet,
  ) => Promise<StudyDeck | null>;
}) {
  return async function GET(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const deck = deckSchema.safeParse(
      new URL(request.url).searchParams.get("deck") ?? undefined,
    );

    if (!deck.success) {
      return new Response(null, { status: 400, headers: PRIVATE });
    }

    const { packId } = await ctx.params;
    const [shelf, focusDeck] = await Promise.all([
      deps.readStudyShelf(userId, packId),
      deck.data && deps.readFocusDeck(userId, packId, deck.data),
    ]);

    if (!shelf) {
      return new Response(null, { status: 404, headers: PRIVATE });
    }

    return Response.json(focusDeck ? { ...shelf, focusDeck } : shelf, {
      headers: PRIVATE,
    });
  };
}
