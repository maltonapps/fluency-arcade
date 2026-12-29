import * as auth from "@fluency-arcade/server/routes/auth";
import * as bests from "@fluency-arcade/server/routes/bests";
import * as breakdown from "@fluency-arcade/server/routes/breakdown";
import * as daily from "@fluency-arcade/server/routes/daily";
import * as due from "@fluency-arcade/server/routes/due";
import * as duels from "@fluency-arcade/server/routes/duels";
import * as gallery from "@fluency-arcade/server/routes/gallery";
import * as gameOver from "@fluency-arcade/server/routes/gameOver";
import * as lessons from "@fluency-arcade/server/routes/lessons";
import * as missed from "@fluency-arcade/server/routes/missed";
import * as playerLang from "@fluency-arcade/server/routes/playerLang";
import * as premium from "@fluency-arcade/server/routes/premium";
import * as progress from "@fluency-arcade/server/routes/progress";
import * as story from "@fluency-arcade/server/routes/story";
import * as study from "@fluency-arcade/server/routes/study";
import * as studyDeal from "@fluency-arcade/server/routes/studyDeal";
import * as training from "@fluency-arcade/server/routes/training";
import * as trainingToday from "@fluency-arcade/server/routes/trainingToday";
import * as username from "@fluency-arcade/server/routes/username";
import * as wordbook from "@fluency-arcade/server/routes/wordbook";
import * as wordStats from "@fluency-arcade/server/routes/wordStats";
import { Hono } from "hono";
import { methodNotAllowed } from "hono/method-not-allowed";

import { authSecret } from "./authSecret.ts";

/** A route's handlers by method, each taking the request and the parts of its address, as both servers call them. */
type Route = Partial<
  Record<
    "GET" | "POST" | "PUT",
    (
      request: Request,
      // `never`: each route names its own parts, and the address below has them.
      context: { params: Promise<never> },
    ) => Promise<Response>
  >
>;

/** Every address of the API (`packages/core/src/lib/apiAddresses.ts` writes them) and the route that answers it. */
const ROUTES: Record<string, Route> = {
  "/api/auth/*": auth,
  "/api/duels": duels,
  "/api/account/player-lang": playerLang,
  "/api/account/premium": premium,
  "/api/account/username": username,
  "/api/packs/:packId/bests/:minigameId": bests,
  "/api/packs/:packId/daily": daily,
  "/api/packs/:packId/due": due,
  "/api/packs/:packId/gallery": gallery,
  "/api/packs/:packId/game-over": gameOver,
  "/api/packs/:packId/lessons": lessons,
  "/api/packs/:packId/missed": missed,
  "/api/packs/:packId/progress": progress,
  "/api/packs/:packId/progress/breakdown": breakdown,
  "/api/packs/:packId/story": story,
  "/api/packs/:packId/study": study,
  "/api/packs/:packId/study/deal": studyDeal,
  "/api/packs/:packId/training": training,
  "/api/packs/:packId/training/today": trainingToday,
  "/api/packs/:packId/wordbook": wordbook,
  "/api/packs/:packId/words/:itemId/stats": wordStats,
};

/** The words the addresses are made of, by which an error report names its route. */
export const ADDRESS_WORDS = new Set(
  Object.keys(ROUTES).flatMap((address) => address.split("/")),
);

/** The API (ADR 0046): the same answers as today's site at the same addresses, and nothing else. */
export const app = new Hono();

// Answers are about one player, so no cache keeps one unless the route says it may.
app.use(async (c, next) => {
  await next();

  if (!c.res.headers.has("Cache-Control")) {
    c.header("Cache-Control", "private, no-store");
  }
});

// Every address refuses without a secret, not only those that read the session.
app.use(async (_, next) => {
  authSecret();
  await next();
});

app.use(
  methodNotAllowed({
    app,
    onMethodNotAllowed: (c, methods) =>
      c.body(null, 405, { Allow: methods.join(", ") }),
  }),
);

app.notFound((c) => c.body(null, 404));

app.onError((error, c) => {
  // Every logged error goes to Sentry too (`reports.ts`).
  console.error(error);

  return c.body(null, 500);
});

for (const [path, route] of Object.entries(ROUTES)) {
  for (const [method, handler] of Object.entries(route)) {
    app.on(method, path, (c) =>
      handler(c.req.raw, { params: Promise.resolve(c.req.param() as never) }),
    );
  }
}
