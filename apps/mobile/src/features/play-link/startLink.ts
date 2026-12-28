import type { Href } from "expo-router";

import type { StoredSettings } from "@/features/settings/storedSettings";

/** The settings the app opens with: as stored. A browser's take a PLAY link's course (`startLink.web.ts`); a phone opens no such links. */
export const openedWith = (stored: StoredSettings): StoredSettings => stored;

/** Where a PLAY link still waiting to open its game goes: never on a phone. */
export const useLinkedGame = (): Href | null => null;
