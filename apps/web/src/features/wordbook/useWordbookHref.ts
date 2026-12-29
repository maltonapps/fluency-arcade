import { packTiers } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";

import { usePackContent } from "@/features/language/usePackContent";

import { useWordbookMemory } from "@fluency-arcade/web-ui/features/wordbook/useWordbookMemory.ts";
import { wordbookHref } from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";

/**
 * Where a link into the Wordbook goes: in the search and filters this
 * browser remembers for the pack, so a click opens it there without a
 * redirect. The server renders plain `/wordbook`, unfiltered.
 */
export function useWordbookHref(packId: string): string {
  const content = usePackContent(packId);
  const offer = content
    ? { tiers: packTiers(content), topics: offeredTopics(content, "words") }
    : { tiers: [], topics: [] };

  return wordbookHref(useWordbookMemory(packId, offer));
}
