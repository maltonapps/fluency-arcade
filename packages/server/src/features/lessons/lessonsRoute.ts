import type { LessonsDone } from "@fluency-arcade/core/features/lessons/lessonsDone";
import {
  type LessonsRead,
  lessonsSendFromJson,
} from "@fluency-arcade/core/features/lessons/lessonsJson";

import { playedAs } from "../../../server/playedAs.ts";

/** The clients keep done lessons themselves; no other cache may keep an account's. */
const PRIVATE = { "Cache-Control": "private, no-store" };

type Ctx = { params: Promise<{ packId: string }> };

type Deps = {
  currentUserId: (request: Request) => Promise<string | null>;
  isPackId: (id: string) => boolean;
};

const refuse = (status: number) =>
  new Response(null, { status, headers: PRIVATE });

/**
 * The finished lessons route's GET (#1519), for clients that can't read the
 * website's pages: the word lessons the signed-in account has done in the
 * pack. The session and the read are passed in so it can be tested without a
 * database (`route.ts` passes the real ones). 401 for a guest, whose lessons
 * stay on the device (ADR 0042), 404 for an unknown pack.
 */
export function lessonsGet(
  deps: Deps & {
    readLessonsDone: (userId: string, packId: string) => Promise<LessonsDone>;
  },
) {
  return async function GET(request: Request, ctx: Ctx) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return refuse(401);
    }

    const { packId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return refuse(404);
    }

    const read: LessonsRead = {
      done: await deps.readLessonsDone(userId, packId),
    };

    return Response.json(read, { headers: PRIVATE });
  };
}

/**
 * The finished lessons route's POST: adds `{ account, done }` to the
 * signed-in account, `account` being the one the lessons were done as. 204
 * once they are in, and adding one twice changes nothing; 409 when another
 * account is signed in, so the sender keeps them for their own; 401 for a
 * guest, 404 for an unknown pack, 400 for a body that doesn't read. The
 * session cookie is SameSite=Lax, so another site's page can't send it with
 * a POST.
 */
export function lessonsPost(
  deps: Deps & {
    writeLessonsDone: (
      userId: string,
      packId: string,
      done: LessonsDone,
    ) => Promise<void>;
  },
) {
  return async function POST(request: Request, ctx: Ctx) {
    const userId = await deps.currentUserId(request);

    if (!userId) {
      return refuse(401);
    }

    const { packId } = await ctx.params;

    if (!deps.isPackId(packId)) {
      return refuse(404);
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return refuse(400);
    }

    const sent = lessonsSendFromJson(body);

    if (!sent) {
      return refuse(400);
    }

    if (!playedAs(userId, sent.account)) {
      return refuse(409);
    }

    await deps.writeLessonsDone(userId, packId, sent.done);

    return new Response(null, { status: 204 });
  };
}
