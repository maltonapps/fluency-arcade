import { connection } from "next/server";

import { readPremium } from "@/features/premium/server/data/premium";
import { premiumGet } from "@/features/premium/server/premiumGet";
import { currentUserId } from "@/server/auth";

const answer = premiumGet({ currentUserId, readPremium });

/** Whether premium shows and the signed-in account has it, for the mobile app: the same answer the web's pages read. */
export async function GET() {
  // A route with only a GET and no path parameters is otherwise run at build time, where there is no session or database.
  await connection();

  return answer();
}
