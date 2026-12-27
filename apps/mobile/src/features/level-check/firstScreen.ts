import { hasMadeUp } from "@fluency-arcade/core/packs/index";

import type { PlayedBy, StoredSettings } from "../settings/storedSettings.ts";

/**
 * A signed-out player's first screen, as the link the protected routes
 * redirect to (#1341): the language step (`/start`) until a language is chosen on the device, then
 * sign-in. The app has no guests (ADR 0008), so nothing else opens.
 */
export const signedOutScreen = (
  packId: string | null,
): "/start" | "/sign-in" => (packId == null ? "/start" : "/sign-in");

/** What a signed-in player's first screen shows. */
export type FirstScreen = "language" | "loading" | "check" | "hub";

/** What the first screen is chosen from, before the server is asked. */
interface Opening extends Pick<StoredSettings, "packId" | "levelCheck"> {
  /** The signed-in account; null only as its session ends. */
  accountId: string | null;
}

/** With the server's answer to whether the account has played. */
interface Asked extends Opening {
  played: boolean | "loading" | "failed";
}

/**
 * Whether the first screen needs to ask if the account has played: only when
 * the answer could show the check, and not again for the account remembered
 * as having played (#1440).
 */
export const asksPlayed = ({
  packId,
  levelCheck,
  accountId,
}: Opening): boolean =>
  packId != null &&
  accountId != null &&
  levelCheck !== "done" &&
  levelCheck !== `played:${accountId}` &&
  hasMadeUp(packId);

/**
 * A signed-in player's first screen (#792, ADR 0032): the language step until a
 * language is chosen, then the level check for an account with no game yet
 * (`played`, as `GET /api/duels` answers) on a pack with made-up words on a
 * device that hasn't had it, else the hub. Only accounts reach it (ADR 0008).
 * While `played` loads it waits, and when asking fails it is the hub: the
 * check is never forced on an error.
 */
export function firstScreen({ played, ...opening }: Asked): FirstScreen {
  if (opening.packId == null) {
    return "language";
  }

  if (!asksPlayed(opening)) {
    return "hub";
  }

  if (played === "loading") {
    return "loading";
  }

  return played === false ? "check" : "hub";
}

/**
 * What the device should now remember as its level check: the account, once
 * the server has said it has played, so its next opening doesn't wait
 * (#1440). Null when there is nothing new to remember.
 */
export const levelCheckToKeep = ({
  played,
  ...opening
}: Asked): PlayedBy | null =>
  played === true && opening.accountId != null && asksPlayed(opening)
    ? `played:${opening.accountId}`
    : null;
