import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { queryOptions } from "@tanstack/react-query";
import {
  AndroidImportance,
  cancelAllScheduledNotificationsAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from "expo-notifications";
import { Linking, Platform } from "react-native";

import type { Reminders } from "./reminderMutation";

/** The Android channel the reminders arrive on; Settings lists it by its name. */
const CHANNEL = "daily-reminder";

/** Where a tapped reminder opens the app. */
export const REMINDER_URL = "/daily";

/** Whether the phone lets the app notify now. It changes outside the app, so it is read again each time the app comes to the front (TanStack Query's focus). */
export const allowedQuery = queryOptions({
  queryKey: ["notifications-allowed"],
  queryFn: async () => (await getPermissionsAsync()).granted,
  networkMode: "always",
});

/**
 * Asks for permission to notify, only now, as NOTIFICATIONS is turned on.
 * Asked again each time, so permission allowed in Settings since counts.
 * Refused for good, the phone shows no prompt: the app's page in its
 * settings opens instead ("settings"), where the player can allow it (#1397).
 * Android shows its prompt only once the app has a channel.
 */
export async function allowReminders(
  channelName: string,
): Promise<"allowed" | "refused" | "settings"> {
  try {
    if (Platform.OS === "android") {
      await setNotificationChannelAsync(CHANNEL, {
        name: channelName,
        importance: AndroidImportance.DEFAULT,
      });
    }

    const now = await getPermissionsAsync();

    if (now.granted) {
      return "allowed";
    }

    if (!now.canAskAgain) {
      await Linking.openSettings();

      return "settings";
    }

    return (await requestPermissionsAsync()).granted ? "allowed" : "refused";
  } catch {
    // The prompt or the settings couldn't open: the switch stays off.
    return "refused";
  }
}

/**
 * Replaces every scheduled reminder with one at each of `times`: none
 * cancels them all. Each is named by its time, so scheduling the same one
 * twice replaces it instead of adding a second. Called only through
 * `reminderMutation`, which runs one at a time.
 */
export async function replaceReminders({
  times,
  body,
}: Reminders): Promise<void> {
  try {
    await cancelAllScheduledNotificationsAsync();
    await Promise.all(
      times.map((date) =>
        scheduleNotificationAsync({
          identifier: `${CHANNEL}-${date.toISOString()}`,
          content: { title: GAME_NAME, body, data: { url: REMINDER_URL } },
          trigger: {
            type: SchedulableTriggerInputTypes.DATE,
            date,
            channelId: CHANNEL,
          },
        }),
      ),
    );
  } catch {
    // Notifications are blocked: no reminder until the next change.
  }
}
