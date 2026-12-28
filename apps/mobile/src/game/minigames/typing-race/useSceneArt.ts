import { createContext, use } from "react";

import { PHONE_ART } from "./sceneArt";

/** How large the scene around a part draws its art. */
export const SceneArtContext = createContext(PHONE_ART);

/** The scene's art size and where Stik sits in it; `pt` gives art pixels as points. */
export function useSceneArt() {
  const art = use(SceneArtContext);

  return { ...art, pt: (pixels: number) => pixels * art.art };
}
