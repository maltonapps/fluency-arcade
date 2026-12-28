import { enterGrammar } from "@/features/language/server/packChoice";

import type { GrammarStartProps } from "@fluency-arcade/web-ui/features/learn/learnSite.ts";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

/**
 * A grammar point's button: opens Avalanche run on it (#1031), in a form
 * with a bound server action like PLAY, so a press before hydration still
 * goes through. A plain `<button>` with the shared button class rather than
 * `Button`, whose press sound is client code the server can't import.
 */
export function LearnGrammarStart({
  packId,
  grammarId,
  className,
  children,
}: GrammarStartProps) {
  return (
    <form action={enterGrammar.bind(null, packId, grammarId)}>
      <button type="submit" className={`${u.button} ${className}`}>
        {children}
      </button>
    </form>
  );
}
