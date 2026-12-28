import { grammarRowName } from "@fluency-arcade/core/features/progress-page/rowName";
import type { GrammarItem, PackShell } from "@fluency-arcade/core/packs/types";
import { LangSpan } from "@fluency-arcade/web-ui/components/LangSpan.tsx";

import { GrammarForm } from "@/components/GrammarForm";

import b from "./breakdown.module.css";

/** A grammar row's name (`grammarRowName`): its form and its meaning in capitals (`은/는 TOPIC PARTICLE`), each in its own language and the words font. */
export function grammarName(
  point: GrammarItem | undefined,
  pack: PackShell,
  t: Parameters<typeof grammarRowName>[2],
) {
  if (!point) {
    return { name: null, spoken: "", where: "" };
  }

  const { form, meaning, spoken, where } = grammarRowName(point, pack, t);

  return {
    name: (
      <>
        <GrammarForm t={form} className={b.words} />{" "}
        <LangSpan t={meaning} className={b.words} />
      </>
    ),
    spoken,
    where,
  };
}
