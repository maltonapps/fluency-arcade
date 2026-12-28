import { shownPackId } from "@fluency-arcade/core/features/language/packCookie";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { loadDailySet } from "@/features/language/server/chosenPack";
import { loadScreen } from "@/server/data/screen";

import { loadDailyStatus } from "./data/dailyPage";

import "server-only";

/**
 * The daily challenge's gate, for the learn screen and the quiz alike: only
 * an account that hasn't completed today's challenge comes in; a guest, a
 * finished account, or a pack with no set today goes back to the hub. The
 * gate is for arriving: when the run's own recording re-renders the page in
 * its server action's response, the finished run stays on its game over.
 */
export async function dailyGate() {
  const screen = await loadScreen();
  const { user } = screen.account;

  if (!user) {
    redirect("/");
  }

  const packId = shownPackId(screen.packId);
  const status = await loadDailyStatus(user.id, packId);
  const items = await loadDailySet(packId, status.day);

  // Next sends this header with a server action, whose response re-renders the page.
  const arriving = !(await headers()).has("next-action");

  if ((arriving && status.doneToday) || items.length === 0) {
    redirect("/");
  }

  return { screen, status, items };
}
