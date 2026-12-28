import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ShownGroup } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type {
  GroupedEntry,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { useId, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";
import { useArrowFocus } from "../../lib/useArrowFocus.ts";
import { GroupCount } from "./GroupCount.tsx";
import { GroupHead, LABEL_CLASS } from "./GroupHead.tsx";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";
import { groupAnchor } from "./wordbookUrl.ts";

import w from "./wordbook.module.css";

/**
 * The list (board Wb52List): one group per label, DUE, LEARNING, NEW then
 * SOLID, each hiding while it has no rows (no matches, while filtered).
 */
export function Groups({
  site,
  pack,
  book,
  groups,
  nav,
}: {
  site: WordbookSite;
  pack: LanguagePack;
  book: WordbookGroups;
  groups: Record<Label, ShownGroup<GroupedEntry>>;
  nav: WordbookNav;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();

  // ↑ ↓ move between the rows' buttons (an open row's details are skipped).
  useArrowFocus(ref, `.${w.head}`);

  return (
    <div
      ref={ref}
      className={`${w.groups} ${nav.loading ? w.busy : ""}`}
      aria-busy={nav.loading}
    >
      {LABELS.map((label) =>
        (groups[label].matched ?? groups[label].total) > 0 ? (
          <Group
            key={label}
            site={site}
            pack={pack}
            id={`${id}-${label}`}
            label={label}
            group={groups[label]}
            at={book.at}
            nav={nav}
          />
        ) : null,
      )}
    </div>
  );
}

/**
 * One label's group, named by its label: its heading, whose button folds it
 * (open at first; board Wb52List's `<h3><button aria-expanded>`), its rows,
 * and SHOW 20 MORE while it has more.
 */
function Group({
  site,
  pack,
  id,
  label,
  group,
  at,
  nav,
}: {
  site: WordbookSite;
  pack: LanguagePack;
  id: string;
  label: Label;
  group: ShownGroup<GroupedEntry>;
  /** When the labels were worked out, for the WHY line. */
  at: Date;
  nav: WordbookNav;
}) {
  const t = useTranslations();
  const [unfolded, setUnfolded] = useState(true);

  return (
    <div
      role="group"
      id={groupAnchor(label)}
      aria-labelledby={`${id}-name`}
      className={w.group}
    >
      <h3 className={w.groupHeading}>
        <Button
          className={`${w.groupHead} ${LABEL_CLASS[label]}`}
          aria-expanded={unfolded}
          aria-controls={`${id}-rows`}
          onClick={() => {
            setUnfolded((u) => !u);
          }}
        >
          <GroupHead
            label={label}
            name={t(`wordbook.labels.${label}`)}
            nameId={`${id}-name`}
            line={t(`wordbook.labelLines.${label}`)}
            count={<GroupCount matched={group.matched} total={group.total} />}
          />
        </Button>
      </h3>
      <div id={`${id}-rows`} hidden={!unfolded}>
        <ol className={w.list}>
          {group.rows.map((e) => (
            <site.Row
              key={e.itemId}
              site={site}
              nav={nav}
              id={`${id}-${e.itemId}`}
              pack={pack}
              entry={e}
              at={at}
            />
          ))}
        </ol>
        {group.more > 0 && (
          <div className={w.more}>
            <site.PlaceLink
              href={nav.moreHref(label)}
              className={w.moreLink}
              onClick={(e) => {
                nav.onMore?.(e, label);
              }}
            >
              {t("wordbook.showMore", { n: group.more })}
            </site.PlaceLink>
          </div>
        )}
      </div>
    </div>
  );
}
