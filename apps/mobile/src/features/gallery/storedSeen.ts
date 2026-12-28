import AsyncStorage from "@react-native-async-storage/async-storage";

/** The last visit's paint stored on the phone under `key` (`seenKey`), for `parseSeen`; null when none or storage can't be read. */
export async function storedSeen(key: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Remembers this visit's paint under `key`. */
export async function writeSeen(key: string, text: string): Promise<void> {
  try {
    await AsyncStorage.setItem(key, text);
  } catch {
    // Storage is full or blocked: the next visit counts from the last one stored.
  }
}
