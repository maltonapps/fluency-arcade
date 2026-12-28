import type { StudyCard } from "@fluency-arcade/core/features/study/flashcards";

/** The app keeps no copy of a deal; no other cache may keep an account's cards. */
const PRIVATE = { "Cache-Control": "private, no-store" };

/** The request's JSON body when it is an object, else undefined. */
async function bodyObject(request: Request): Promise<object | undefined> {
  try {
    const body: unknown = await request.json();

    return typeof body === "object" && body !== null && !Array.isArray(body)
      ? body
      : undefined;
  } catch {
    // Not JSON: answered as a bad request.
    return undefined;
  }
}

/**
 * The study deal route's POST, for the mobile app (#780): a flashcard
 * session's cards in the route's pack, the same read as the web's
 * `loadStudyDeal`, whose schema checks the body (`readStudyDeal`). The
 * session and the read are passed in so it can be tested without a
 * database (`src/routes/` passes the real ones). 401 for a guest, who
 * studies nothing (ADR 0008), 400 for a deal that doesn't read.
 */
export function studyDealPost(deps: {
  currentUserId: (request: Request) => Promise<string | null>;
  readStudyDeal: (
    userId: string,
    input: unknown,
  ) => Promise<StudyCard[] | null>;
}) {
  return async function POST(
    request: Request,
    ctx: { params: Promise<{ packId: string }> },
  ) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return new Response(null, { status: 401, headers: PRIVATE });
    }

    const [{ packId }, body] = await Promise.all([
      ctx.params,
      bodyObject(request),
    ]);
    const cards = body
      ? await deps.readStudyDeal(userId, { ...body, packId })
      : null;

    return cards
      ? Response.json(cards, { headers: PRIVATE })
      : new Response(null, { status: 400, headers: PRIVATE });
  };
}
