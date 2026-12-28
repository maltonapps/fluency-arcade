/**
 * Story mode's scene list (#594): which chip each scene shows, and where a
 * cleared game's NEXT SCENE goes. Plain functions, so they can be tested
 * with `node --test`.
 */

/** What the list needs of a scene: its id, and whether it is a premium story (#1471). */
type Listed = { id: string; premium?: true };

/**
 * A scene's chip: CLEARED, PLAY lit for the first scene not cleared yet,
 * PLAY outlined for the rest, locked behind sign-in (a guest's scenes after
 * the first), or locked behind premium (a premium story, for an account
 * without it).
 */
export type SceneState = "cleared" | "next" | "later" | "locked" | "premium";

/** The scenes an account has cleared, by id; null for a guest, who plays only the first. */
type Cleared = Partial<Record<string, unknown>> | null;

/** The scenes that aren't premium stories: all an account without premium can play. */
export const freeScenes = <S extends Listed>(scenes: readonly S[]): S[] =>
  scenes.filter((s) => !s.premium);

/** The pack's scenes a player sees: the premium stories only once premium is on sale (ADR 0040). */
export const shownScenes = <S extends Listed>(
  scenes: readonly S[],
  onSale: boolean,
): S[] => (onSale ? [...scenes] : freeScenes(scenes));

/** Whether a scene is a premium story an account can't open, as it doesn't have premium (`hasPremium`). */
export const isPremiumLocked = (
  scene: Pick<Listed, "premium">,
  hasPremium: boolean,
): boolean => scene.premium === true && !hasPremium;

/**
 * Each scene's chip, in order. Every scene is open to an account, in any
 * order, but a premium story only with premium: without it one is locked
 * even if it was cleared, which shows again once premium is back.
 */
export function sceneStates(
  scenes: readonly Listed[],
  cleared: Cleared,
  hasPremium: boolean,
): SceneState[] {
  if (cleared === null) {
    return scenes.map((_, i) => (i === 0 ? "next" : "locked"));
  }

  const next = scenes.findIndex(
    (s) => !isPremiumLocked(s, hasPremium) && cleared[s.id] === undefined,
  );

  return scenes.map((s, i) => {
    if (isPremiumLocked(s, hasPremium)) {
      return "premium";
    }

    return cleared[s.id] !== undefined
      ? "cleared"
      : i === next
        ? "next"
        : "later";
  });
}

/**
 * The scene NEXT SCENE opens after `sceneId` is cleared: the first one not
 * cleared yet after it, going round to those before, and never a locked
 * premium story. None when every other scene is cleared or locked, or for a
 * guest, who has only the first.
 */
export function nextScene<S extends Listed>(
  scenes: readonly S[],
  cleared: Cleared,
  sceneId: string,
  hasPremium: boolean,
): S | undefined {
  if (cleared === null) {
    return undefined;
  }

  const at = scenes.findIndex((s) => s.id === sceneId);
  const round = [...scenes.slice(at + 1), ...scenes.slice(0, at)];

  return round.find(
    (s) => !isPremiumLocked(s, hasPremium) && cleared[s.id] === undefined,
  );
}
