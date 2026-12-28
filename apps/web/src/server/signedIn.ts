import { currentUserId } from "@fluency-arcade/server/auth";
import { headers } from "next/headers";

import "server-only";

/** The signed-in user's id for a page or a server action, or null for a guest: `currentUserId`, with the headers Next.js gives. */
export const signedInUserId = async () =>
  currentUserId({ headers: await headers() });
