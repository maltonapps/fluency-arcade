import type { Topic } from "../../packs/topics.ts";
import type { LanguagePack } from "../../packs/types.ts";
import { type FocusKey, focusKindName } from "../wordbook/focusKindName.ts";
import type { TrainingReason } from "./training.ts";

/** An app's translator, which reads the keys a set's name needs. */
type SetCopy = (
  key:
    | FocusKey
    | `study.sets.${"due" | "new" | "trouble"}`
    | `topics.names.${Topic}`
    | "wordbook.focus.ways.typing",
  values?: Record<string, string>,
) => string;

/** Why a training's set was picked, as its card and its result name it: DUE, a topic, or ENGLISH TO KOREAN. */
export function trainingSetName(
  reason: TrainingReason,
  pack: Pick<LanguagePack, "meta">,
  t: SetCopy,
): string {
  switch (reason.kind) {
    case "due":
    case "new":
    case "trouble":
      return t(`study.sets.${reason.kind}`);
    case "topic":
      return t(`topics.names.${reason.topic}`);
    case "way":
      return (
        reason.way === "typing"
          ? t("wordbook.focus.ways.typing")
          : focusKindName(reason.way, pack, t)
      ).toUpperCase();
  }
}
