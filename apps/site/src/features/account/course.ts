import {
  knownPackId,
  PACK_COOKIE,
  shownPackId,
} from "@fluency-arcade/core/features/language/packCookie";
import { listPacks } from "@fluency-arcade/core/packs/index";

import { COURSE_PARAM } from "./courseLink.ts";

/** How long the choice is kept: a year, renewed each time an address names one. */
const YEAR_S = 365 * 24 * 60 * 60;

/** The course a signed-in page shows. */
export interface Course {
  packId: string;
  /** The course the address names, which the page's own links keep; null for none. */
  asked: string | null;
  /** The `Set-Cookie` that remembers it; null when the address names none. */
  setCookie: string | null;
}

const known = (id: string | null | undefined) =>
  knownPackId(
    id,
    listPacks().map((p) => p.id),
  );

/** The course cookie's value. React Router's own cookies are encoded; today's site writes this one plain. */
const cookieOf = (request: Request) =>
  request.headers
    .get("cookie")
    ?.split("; ")
    .find((c) => c.startsWith(`${PACK_COOKIE}=`))
    ?.slice(PACK_COOKIE.length + 1);

/** The course `?course=` names, remembered; else the one remembered; else the default. */
export function courseOf(request: Request): Course {
  const { protocol, searchParams } = new URL(request.url);
  const asked = known(searchParams.get(COURSE_PARAM));

  return {
    packId: asked ?? shownPackId(known(cookieOf(request))),
    asked,
    setCookie:
      asked &&
      `${PACK_COOKIE}=${asked}; Max-Age=${String(YEAR_S)}; Path=/; HttpOnly; SameSite=Lax${protocol === "https:" ? "; Secure" : ""}`,
  };
}
