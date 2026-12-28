import {
  type Label,
  LABELS,
} from "@fluency-arcade/core/features/wordbook/itemLabel";
import type { ShownGroup } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type {
  GroupedEntry,
  WordbookGroups,
} from "@fluency-arcade/core/features/wordbook/wordbook";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";

import { useArrowFocus } from "@/lib/useArrowFocus";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { GroupCount, GroupHead, LABEL_CLASS } from "./GroupHead";
import { Row } from "./Row";
import { useBook } from "./useBook";
import type { WordbookNav } from "./useWordbookNav";
import { WordbookLink } from "./WordbookLink";
import { groupAnchor } from "./wordbookUrl";

import w from "./wordbook.module.css";

/**
 * The list (board Wb52List): one group per label, DUE, LEARNING, NEW then
 * SOLID, each hiding while it has no rows (no matches, while filtered).
 */
export function Groups({
  book,
  groups,
  nav,
}: {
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
  id,
  label,
  group,
  at,
  nav,
}: {
  id: string;
  label: Label;
  group: ShownGroup<GroupedEntry>;
  /** When the labels were worked out, for the WHY line. */
  at: Date;
  nav: WordbookNav;
}) {
  const t = useTranslations();
  const { pack } = useBook();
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
            <Row
              key={e.itemId}
              id={`${id}-${e.itemId}`}
              pack={pack}
              entry={e}
              at={at}
              open={nav.open === e.itemId}
              onToggle={() => {
                nav.toggle(e.itemId);
              }}
            />
          ))}
        </ol>
        {group.more > 0 && (
          <div className={w.more}>
            <WordbookLink
              href={nav.moreHref(label)}
              className={w.moreLink}
              onClick={(e) => {
                nav.onMore(e, label);
              }}
            >
              {t("wordbook.showMore", { n: group.more })}
            </WordbookLink>
          </div>
        )}
      </div>
    </div>
  );
}
