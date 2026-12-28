import { readPremium } from "@/features/premium/server/data/premium";
import { premiumGet } from "@/features/premium/server/premiumGet";
import { currentUserId } from "@/server/auth";

/** Whether premium shows and the signed-in account has it, for the mobile app: the same answer the web's pages read. */
export const GET = premiumGet({ currentUserId, readPremium });
