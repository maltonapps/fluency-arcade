import { currentUserId } from "../auth.ts";
import { readPremium } from "../features/premium/data/premium.ts";
import { premiumGet } from "../features/premium/premiumGet.ts";

/** Whether premium shows and the signed-in account has it, for the mobile app: the same answer the web's pages read. */
export const GET = premiumGet({ currentUserId, readPremium });
