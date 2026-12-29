import { useQuery } from "@tanstack/react-query";
import type { ComponentProps } from "react";

import { wordStatsQuery } from "@/features/wordbook/wordStats";

import { Details } from "@fluency-arcade/web-ui/features/wordbook/Details.tsx";

/**
 * An opened row's stats: the round log's part comes from the word stats
 * route through TanStack Query, and the drawer opens once it arrives (at once
 * when pressing, hovering or focusing the row fetched it, or it was opened
 * before), so it never changes height under the player's eyes.
 */
export function OpenDetails(
  props: Omit<ComponentProps<typeof Details>, "detail">,
) {
  const { data, isError } = useQuery(
    wordStatsQuery(props.pack.meta.id, props.entry.itemId),
  );

  if (data) {
    return <Details {...props} detail={data} />;
  }

  return isError ? <Details {...props} detail="failed" /> : null;
}
