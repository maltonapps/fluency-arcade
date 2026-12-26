import { createContext, type ReactNode, use, useState } from "react";

import { isOpened, type SceneStep, withOpened } from "./openedSteps";

interface StorySteps {
  /** Whether the pack's scene's step was opened since the app opened. */
  seen: (packId: string, sceneId: string, step: SceneStep) => boolean;
  /** Marks the pack's scene's step as opened. */
  mark: (packId: string, sceneId: string, step: SceneStep) => void;
}

const StoryStepsContext = createContext<StorySteps | null>(null);

/**
 * The scene steps opened while the app runs (#594: nothing about them is
 * kept, as the web keeps them for a browser session): a tick on LISTEN and
 * WORDS on the scene's page.
 */
export function StoryStepsProvider({ children }: { children: ReactNode }) {
  const [opened, setOpened] = useState<readonly string[]>([]);

  return (
    <StoryStepsContext
      value={{
        seen: (packId, sceneId, step) =>
          isOpened(opened, packId, sceneId, step),
        mark: (packId, sceneId, step) =>
          setOpened((o) => withOpened(o, packId, sceneId, step)),
      }}
    >
      {children}
    </StoryStepsContext>
  );
}

export function useStorySteps(): StorySteps {
  const steps = use(StoryStepsContext);

  if (!steps) {
    throw new Error("useStorySteps needs a StoryStepsProvider above it");
  }

  return steps;
}
