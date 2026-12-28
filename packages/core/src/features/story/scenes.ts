/**
 * Story mode's scenes (#594): plain rules about a pack's `scenes.json`, and
 * the checks `pnpm check:packs` runs on it beyond its shape (`scenesSchema`).
 * Pure, so the tests share them.
 */
import { STORY_LISTEN } from "../../config/game.ts";
import type { Item, Scene, SceneLine } from "../../packs/types.ts";

/** One item a line uses, as the line says it: its form, or the item's target word. */
export const formIn = (
  tag: SceneLine["items"][number],
  item: Pick<Item, "target">,
): string => tag.form ?? item.target;

/** A scene's words: the items its lines are tagged with, once each, in order of first use. */
export const sceneWordIds = (scene: Scene): string[] => [
  ...new Set(scene.lines.flatMap((l) => l.items.map((i) => i.id))),
];

/** One of a scene's words as WORDS shows it. */
export type SceneWord = {
  id: string;
  target: string;
  /** Its first meaning. */
  base: string;
  /** The pack's note on the word, if it has one. */
  note: string | null;
};

/**
 * A scene's words as WORDS lists them: its tagged items in order of first
 * use, each with its first meaning and the pack's note (`notes`, by item
 * id). An item the pack doesn't have is left out.
 */
export function sceneWords(
  items: readonly Item[],
  scene: Scene,
  notes: Partial<Record<string, string>>,
): SceneWord[] {
  const byId = new Map(items.map((item) => [item.id, item]));

  return sceneWordIds(scene).flatMap((id) => {
    const item = byId.get(id);

    return item
      ? [
          {
            id,
            target: item.target,
            base: typeof item.base === "string" ? item.base : item.base[0],
            note: notes[id] ?? null,
          },
        ]
      : [];
  });
}

/** A grammar point a line's breakdown names, as LISTEN shows it under the part. */
export type BreakdownGrammar = { id: string; target: string; base: string };

/**
 * The pack's grammar points the scene's breakdowns name, once each, so
 * LISTEN gets only those (#783). An id the pack doesn't have is left out.
 */
export function breakdownGrammar(
  scene: Scene,
  items: readonly Item[],
): BreakdownGrammar[] {
  const ids = new Set(
    scene.lines.flatMap((l) => l.breakdown.map((p) => p.grammar)),
  );

  return items.flatMap((item) =>
    item.kind === "grammar" && ids.has(item.id)
      ? [{ id: item.id, target: item.target, base: item.base }]
      : [],
  );
}

/** A part of a line's breakdown with the grammar point it names, or `null` for none (or one the list lacks). */
export type BreakdownPartView = SceneLine["breakdown"][number] & {
  point: BreakdownGrammar | null;
};

/**
 * A line's breakdown as LISTEN's BREAKDOWN shows it, in both apps (#783,
 * #877): its parts in order, each with its grammar point from `grammar`.
 */
export function breakdownParts(
  line: SceneLine,
  grammar: readonly BreakdownGrammar[],
): BreakdownPartView[] {
  return line.breakdown.map((part) => ({
    ...part,
    point: grammar.find((g) => g.id === part.grammar) ?? null,
  }));
}

/** The lines the player plays, in order. */
export const youLines = (scene: Scene): SceneLine[] =>
  scene.lines.filter((l) => l.speaker === "you");

/** How long LISTEN waits for a line to be said before going on, when the browser never says it ended. */
export const sayingMaxMs = (text: string): number =>
  STORY_LISTEN.sayingMaxMs + text.length * STORY_LISTEN.perCharMs;

/** Whether the line says `form` exactly once: Medium can gap only such a word, as a second copy would show the answer. */
export const saidOnce = (line: SceneLine, form: string): boolean =>
  line.target.split(form).length === 2;

/**
 * What is wrong with a pack's scenes: ids used once, the premium stories
 * after the free ones and never first (a guest plays the first), every tagged item real
 * and said in its line, at least one YOU line, and every YOU line tagged with
 * at least one item (the item its round counts against), one of them said
 * only once in it (the one Medium can gap), every line's tiles joining back
 * into it, and every line's breakdown true to the line (`breakdownProblems`,
 * #783; `scenesSchema` requires one).
 */
export function sceneProblems(
  scenes: readonly Scene[],
  items: readonly Item[],
): string[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const seen = new Set<string>();
  const problems: string[] = [];
  const firstPremium = scenes.findIndex((s) => s.premium);

  if (firstPremium === 0) {
    problems.push(`scenes.json ${scenes[0].id}: the first scene must be free`);
  }

  for (const [index, scene] of scenes.entries()) {
    const at = `scenes.json ${scene.id}`;

    if (seen.has(scene.id)) {
      problems.push(`${at}: id used twice`);
      continue;
    }

    seen.add(scene.id);

    if (!scene.premium && firstPremium >= 0 && index > firstPremium) {
      problems.push(`${at}: a free scene after a premium one`);
    }

    if (youLines(scene).length === 0) {
      problems.push(`${at}: no YOU line`);
    }

    for (const [i, line] of scene.lines.entries()) {
      const lineAt = `${at} line ${i + 1}`;

      if (line.speaker === "you" && line.items.length === 0) {
        problems.push(`${lineAt}: a YOU line needs at least one item`);
      } else if (
        line.speaker === "you" &&
        !line.items.some((tag) => {
          const item = byId.get(tag.id);

          // An unknown item or a form not in the line is reported below.
          return !item || line.target.split(formIn(tag, item)).length <= 2;
        })
      ) {
        problems.push(`${lineAt}: a YOU line needs an item it says only once`);
      }

      if (line.tiles && line.tiles.join("") !== line.target) {
        problems.push(`${lineAt}: tiles don't join to "${line.target}"`);
      }

      problems.push(
        ...breakdownProblems(line, byId).map((p) => `${lineAt}: ${p}`),
      );

      for (const tag of line.items) {
        const item = byId.get(tag.id);

        if (!item) {
          problems.push(`${lineAt}: no item ${tag.id}`);
        } else if (!line.target.includes(formIn(tag, item))) {
          problems.push(`${lineAt}: ${formIn(tag, item)} is not in the line`);
        }
      }
    }
  }

  return problems;
}

/**
 * What is wrong with a line's breakdown: each part said in the line, after
 * the part before it, and each grammar id one of the pack's grammar points.
 */
function breakdownProblems(
  line: SceneLine,
  byId: ReadonlyMap<string, Item>,
): string[] {
  const problems: string[] = [];
  let from = 0;

  for (const part of line.breakdown) {
    const at = line.target.indexOf(part.text, from);

    if (at < 0) {
      problems.push(`breakdown part ${part.text} is not in the line in order`);
    } else {
      from = at + part.text.length;
    }

    if (part.grammar && byId.get(part.grammar)?.kind !== "grammar") {
      problems.push(`no grammar point ${part.grammar}`);
    }
  }

  return problems;
}

/** The scene's line a story round's prompt id names (`<scene>.<number in the scene, from 1>`), counted from 0. */
export const lineOfPrompt = (promptId: string): number =>
  Number(promptId.slice(promptId.lastIndexOf(".") + 1)) - 1;

/** The number a story round's line has for the player, in play and in TO REVIEW: its place among the YOU lines, from 1. */
export const youLineNumber = (scene: Scene, promptId: string): number =>
  youLines(scene).indexOf(scene.lines[lineOfPrompt(promptId)]) + 1;
