import {
  gameName,
  tierName,
} from "@fluency-arcade/core/features/wordbook/filterNames";
import {
  GAMES,
  isFiltering,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useTranslations } from "use-intl";

import { Select } from "../../components/ui/Select.tsx";
import { ToggleGroup } from "../../components/ui/ToggleGroup.tsx";
import type { WordbookNav } from "./wordbookNav.ts";
import type { WordbookSite } from "./wordbookSite.ts";

import w from "./wordbook.module.css";

/** A filter group: its capital label over joined toggles, `cols` to a row. */
function Group<T extends string>({
  label,
  cols,
  options,
  value,
  onChange,
  renderOption,
}: {
  label: string;
  cols: 2 | 3 | 4;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  renderOption: (option: T) => string;
}) {
  return (
    <div className={w.field}>
      <span className={w.fieldLabel} aria-hidden="true">
        {label.toUpperCase()}
      </span>
      <ToggleGroup
        label={label}
        className={`${w.toggleGrid} ${w[`cols${String(cols)}`]}`}
        options={options}
        value={value}
        onValueChange={onChange}
        renderOption={renderOption}
      />
    </div>
  );
}

/**
 * The Game, Difficulty and Topic filters, and CLEAR FILTERS while the list
 * is searched or filtered, in FILTER's dialog. Topic is a native menu, as in
 * a word game's SETTINGS: its ten don't fit a row of toggles. A pack with no
 * topics has no Topic group.
 */
export function FilterFields({
  site: { PlaceLink },
  nav,
  onClear,
}: {
  site: WordbookSite;
  nav: WordbookNav;
  /** Runs as CLEAR FILTERS is followed, after the site's own (`nav.onClear`). */
  onClear?: () => void;
}) {
  const t = useTranslations();

  const { filters } = nav.asked;
  const { tiers, topics, refine } = nav;
  const tierOptions = ["all", ...tiers.map(String)];

  return (
    <>
      <Group
        label={t("wordbook.gameFilter")}
        cols={2}
        options={GAMES}
        value={filters.game}
        onChange={(game) => refine({ ...filters, game })}
        renderOption={(g) => gameName(g, t)}
      />
      <Group
        label={t("wordbook.difficultyFilter")}
        cols={tierOptions.length === 4 ? 4 : 2}
        options={tierOptions}
        value={String(filters.tier)}
        onChange={(v) =>
          refine({
            ...filters,
            tier: tiers.find((n) => String(n) === v) ?? "all",
          })
        }
        renderOption={(v) =>
          v === "all" ? t("wordbook.filterAll") : tierName(Number(v), t)
        }
      />
      {topics.length > 0 && (
        <div className={w.field}>
          <span className={w.fieldLabel} aria-hidden="true">
            {t("topics.label").toUpperCase()}
          </span>
          <Select
            aria-label={t("topics.label")}
            value={filters.topic}
            onChange={(e) => {
              refine({
                ...filters,
                topic: topics.find((v) => v === e.target.value) ?? "all",
              });
            }}
          >
            <option value="all">{t("topics.all")}</option>
            {topics.map((v) => (
              <option key={v} value={v}>
                {t(`topics.names.${v}`)}
              </option>
            ))}
          </Select>
        </div>
      )}
      {isFiltering(filters) && (
        <PlaceLink
          href={nav.clearHref}
          className={w.clear}
          onClick={() => {
            nav.onClear?.();
            onClear?.();
          }}
        >
          {t("wordbook.clearFilters")}
        </PlaceLink>
      )}
    </>
  );
}
