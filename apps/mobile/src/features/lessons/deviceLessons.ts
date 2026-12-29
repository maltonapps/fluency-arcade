import AsyncStorage from "@react-native-async-storage/async-storage";

import { api } from "@/features/account/api";

import { heldLessons } from "./heldLessons";

/** The word lessons this device holds until they are on the account. */
export const deviceLessons = heldLessons(AsyncStorage, api);
