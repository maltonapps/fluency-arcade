import { setUpAuth } from "@fluency-arcade/server/auth";

import { authSecret } from "./authSecret.ts";
import { countRequest, type Limiters } from "./limits.ts";
import { ADDRESS_HEADER } from "./visitorAddress.ts";

/** Sets sign-in up for Cloudflare. What only its runtime has is handed in, so the unit tests run without it. */
export function setUpSignIn({
  limits,
  afterAnswer,
}: {
  limits: Limiters;
  /** Keeps the Worker running until work that outlasts its answer is done. */
  afterAnswer: (work: Promise<unknown>) => void;
}) {
  setUpAuth({
    addressHeader: ADDRESS_HEADER,
    secret: authSecret,
    countRequest: countRequest(limits),
    afterAnswer,
  });
}
