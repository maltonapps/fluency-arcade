import { createContext, use } from "react";

import { PHONE_LOOK } from "./wordbiesLayout";

/** How the scene around a part is drawn; a phone's outside one (game over's strip, at every size). */
export const SceneLookContext = createContext(PHONE_LOOK);

export const useSceneLook = () => use(SceneLookContext);
