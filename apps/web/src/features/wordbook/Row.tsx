"use client";

import { useQueryClient } from "@tanstack/react-query";

import { RowView } from "@fluency-arcade/web-ui/features/wordbook/RowView.tsx";
import type { RowProps } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";

import { OpenDetails } from "./OpenDetails";
import { wordStatsQuery } from "./wordStats";

/** One item's row (`RowView`), its stats read from the word stats route. */
export function Row(props: RowProps) {
  const { site, nav, id, pack, entry, at } = props;
  const queryClient = useQueryClient();
  // Pressing, hovering or focusing fetches the stats, so most opens show them at once.
  const prefetch = async () => {
    try {
      await queryClient.query(wordStatsQuery(pack.meta.id, entry.itemId));
    } catch {
      // Nothing to show yet: opening the row asks again and shows the failure.
    }
  };

  return (
    <RowView
      {...props}
      onIntent={() => {
        void prefetch();
      }}
    >
      {nav.open === entry.itemId && (
        <OpenDetails
          site={site}
          list={nav.list}
          pressed={nav.pressed}
          id={`${id}-details`}
          pack={pack}
          entry={entry}
          at={at}
        />
      )}
    </RowView>
  );
}
