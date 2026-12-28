import {
  type AskedScript,
  askedScript,
} from "@fluency-arcade/core/features/level-check/levelCheck";
import {
  type ToneSyllable,
  toneSyllables,
} from "@fluency-arcade/core/features/script/tones";
import {
  hasScriptLesson,
  loadPack,
  loadScriptLetters,
  loadScriptTones,
} from "@fluency-arcade/core/packs/index";
import type {
  PackShell,
  ScriptLetter,
  ScriptTone,
} from "@fluency-arcade/core/packs/types";
import { queryOptions } from "@tanstack/react-query";

/** The scripts the app's lesson teaches: Hangul (#1046), hiragana (#1052) and Chinese with its tones (#1053). */
const APP_SCRIPTS: readonly AskedScript[] = ["hangul", "japanese", "han"];

/**
 * Whether NOT YET on the level check opens the pack's script lesson
 * (#1046): a pack with one, in a script the app teaches yet; NOT YET
 * elsewhere sets Easy and leaves.
 */
export function opensScriptLesson(pack: PackShell): boolean {
  const script = askedScript(pack);

  return (
    script != null &&
    APP_SCRIPTS.includes(script) &&
    hasScriptLesson(pack.meta.id)
  );
}

/** What a script lesson teaches: its letters, the tones taught first (none for most packs), and the syllables their drill plays. */
interface ScriptLessonContent {
  letters: ScriptLetter[];
  tones: ScriptTone[];
  syllables: ToneSyllable[];
}

/** The pack's script lesson, as the web's `/read` page loads it; the pack's words only where there are tones to drill. */
export async function loadScriptLesson(
  packId: string,
): Promise<ScriptLessonContent> {
  const [letters, tones] = await Promise.all([
    loadScriptLetters(packId),
    loadScriptTones(packId),
  ]);
  const syllables =
    tones.tones.length > 0
      ? toneSyllables((await loadPack(packId)).words, tones)
      : [];

  return { letters, tones: tones.tones, syllables };
}

/** The pack's script lesson, from the app's own bundle: it never changes while it runs. */
export const scriptLessonQuery = (packId: string) =>
  queryOptions({
    queryKey: ["scriptLesson", packId],
    queryFn: () => loadScriptLesson(packId),
    // From the app itself: no connection to wait for.
    networkMode: "always",
    staleTime: Infinity,
  });
