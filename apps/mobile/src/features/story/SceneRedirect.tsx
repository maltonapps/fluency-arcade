import { Redirect } from "expo-router";

import { Screen } from "@/components/Screen";

import type { SceneElsewhere } from "./useOpenScene";

/** What a scene's route shows when its scene can't open: the screen it goes to, or an empty one until that is known. */
export function SceneRedirect({ to }: { to: SceneElsewhere }) {
  return to ? <Redirect href={to} /> : <Screen>{null}</Screen>;
}
