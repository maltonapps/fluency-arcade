import type { Progress } from "@fluency-arcade/core/features/progress-page/progressJson";
import { useQuery } from "@tanstack/react-query";

import { usePremium } from "@/features/premium/usePremium";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";

/**
 * Whether the page's premium parts show locked (#1435): as the server says
 * with the figures, and before them as the Wordbook that opens the page was
 * told, else what is known of the account, so nothing moves as they arrive.
 */
export function useStatsLocked(packId: string, progress: Progress | undefined) {
  const { data: premium } = usePremium();
  const { data: book } = useQuery(wordbookQuery(packId));

  if (progress) {
    return progress.locked === true;
  }

  if (book?.boards.today) {
    return book.boards.today.locked !== undefined;
  }

  return premium ? premium.onSale && !premium.premium : false;
}
