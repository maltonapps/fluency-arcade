import { Details } from "@fluency-arcade/web-ui/features/wordbook/Details.tsx";
import { RowView } from "@fluency-arcade/web-ui/features/wordbook/RowView.tsx";
import type { RowProps } from "@fluency-arcade/web-ui/features/wordbook/wordbookSite.ts";
import { useEscape } from "@fluency-arcade/web-ui/lib/useEscape.ts";

import { useWordStats } from "./useWordStats";
import { useWordbookParts } from "./wordbookParts";

/** One item's row with its stats; Escape closes it before it would leave the page. */
export function Row(props: RowProps) {
  const { site, nav, id, pack, entry, at } = props;
  const { opened } = useWordbookParts();
  const { itemId } = entry;
  const open = nav.open === itemId;
  const { stats, onIntent } = useWordStats({
    packId: pack.meta.id,
    itemId,
    open,
    pressed: nav.pressed,
    given: opened?.itemId === itemId ? opened.detail : undefined,
  });

  useEscape(
    () => {
      nav.toggle(itemId);
    },
    { enabled: open, inner: true },
  );

  return (
    <RowView {...props} onIntent={onIntent}>
      {open && stats && (
        <Details
          site={site}
          list={nav.list}
          pressed={nav.pressed}
          id={`${id}-details`}
          pack={pack}
          entry={entry}
          at={at}
          detail={stats}
        />
      )}
    </RowView>
  );
}
