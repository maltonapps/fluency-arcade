import type {
  Training,
  TrainingToday,
  TrainingView,
} from "@fluency-arcade/core/features/training/training";
import { isPackId } from "@fluency-arcade/core/packs/index";

import { saverOf } from "../../playedAs.ts";

/** The app keeps the answers with TanStack Query; no other cache may keep an account's training. */
const PRIVATE = { "Cache-Control": "private, no-store" };

const refuse = (status: number) =>
  new Response(null, { status, headers: PRIVATE });

/** Who asks and whether there is any training to ask about, passed in so the routes can be tested without a database (each file in `src/routes/` passes the real ones). */
type Access = {
  currentUserId: (request: Request) => Promise<string | null>;
  onSale: () => boolean;
};

type Context = { params: Promise<{ packId: string }> };

/** The account and the pack a request may ask about, or its refusal: 404 while premium isn't on sale (ADR 0040) and for an unknown pack, 401 for a guest, 412 for a START pressed as another account (`saverOf`; a read names none). */
async function allowed(
  { currentUserId, onSale }: Access,
  request: Request,
  ctx: Context,
) {
  const { packId } = await ctx.params;

  if (!onSale() || !isPackId(packId)) {
    return refuse(404);
  }

  const userId = await saverOf(currentUserId, request);

  return userId instanceof Response ? userId : { userId, packId };
}

/** A GET that answers what `read` finds for the account in the route's pack. */
const reader =
  <T>({
    read,
    ...access
  }: Access & { read: (userId: string, packId: string) => Promise<T> }) =>
  async (request: Request, ctx: Context) => {
    const asked = await allowed(access, request, ctx);

    return asked instanceof Response
      ? asked
      : Response.json(await read(asked.userId, asked.packId), {
          headers: PRIVATE,
        });
  };

/** The start screen's GET (#1463): the same read as the web's `/training`. */
export const trainingGet = reader<TrainingView>;

/** The hub card's GET: whether today's is done, and whether it is locked. */
export const trainingTodayGet = reader<TrainingToday>;

/** The request's JSON body when it is an object, else null. */
async function bodyObject(request: Request): Promise<object | null> {
  try {
    const body: unknown = await request.json();

    return typeof body === "object" && !Array.isArray(body) ? body : null;
  } catch {
    // Not JSON: answered as a bad request.
    return null;
  }
}

/**
 * START's POST: the web's `startTraining`, whose schema checks the body
 * (`{ level }`; the pack is the route's). 409 when the account may not play
 * today's after all, or it has nothing to ask.
 */
export const trainingPost =
  ({
    start,
    ...access
  }: Access & {
    start: (userId: string, input: unknown) => Promise<Training | null>;
  }) =>
  async (request: Request, ctx: Context) => {
    const asked = await allowed(access, request, ctx);

    if (asked instanceof Response) {
      return asked;
    }

    const body = await bodyObject(request);

    if (!body) {
      return refuse(400);
    }

    const dealt = await start(asked.userId, { ...body, packId: asked.packId });

    return dealt ? Response.json(dealt, { headers: PRIVATE }) : refuse(409);
  };
