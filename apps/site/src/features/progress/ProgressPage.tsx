import type { InterfaceLang } from "@fluency-arcade/core/i18n/interfaceLangs";
import { use } from "react";
import { useTranslations } from "use-intl";

import { BreakdownCards } from "@fluency-arcade/web-ui/features/progress-page/BreakdownCards.tsx";
import { Findings } from "@fluency-arcade/web-ui/features/progress-page/Findings.tsx";
import { ProgressFigures } from "@fluency-arcade/web-ui/features/progress-page/ProgressFigures.tsx";
import { ProgressLanes } from "@fluency-arcade/web-ui/features/progress-page/ProgressLanes.tsx";
import {
  ProgressParts,
  type ProgressView,
} from "@fluency-arcade/web-ui/features/progress-page/ProgressParts.tsx";

import { withCourse } from "../account/courseLink";
import { type GameApp, practiceUrl, premiumUrl } from "../account/gameApp";
import { PageFailed } from "../account/PageFailed";
import { SwitchLink } from "../account/SwitchLink";
import type { ProgressPageData } from "./progressReads";

/** The figures; the load-failed line in their place. */
function Figures({ view, reading }: PartProps<"progress">) {
  const progress = use(reading);

  if (progress === "failed") {
    return <PageFailed />;
  }

  return (
    <ProgressFigures
      {...view}
      language={view.pack.meta.target.name}
      progress={progress}
    />
  );
}

/** The lanes and PACK COVERAGE; nothing after a failed read, which the figures over them say. */
function Lanes({ view, reading }: PartProps<"progress">) {
  const progress = use(reading);

  return progress === "failed" ? null : (
    <ProgressLanes {...view} progress={progress} />
  );
}

/** TROUBLE WORDS and WEAK SPOTS; left out when they fail. */
function Found({ view: { site }, reading }: PartProps<"found">) {
  const found = use(reading);

  return found && <Findings site={site} {...found} />;
}

function Cards({ view, reading }: PartProps<"rows">) {
  const rows = use(reading);

  return rows === "failed" ? (
    <PageFailed inCard />
  ) : (
    <BreakdownCards {...view} rows={rows} />
  );
}

/** One part of the page and its read, on its way. */
type PartProps<Read extends "progress" | "found" | "rows"> = {
  view: ProgressView;
  reading: NonNullable<ProgressPageData[Read]>;
};

/** The Progress page (#596) of a signed-in player: today's, each part behind its skeleton until its read arrives. */
export function ProgressPage({
  data: { progress, found, rows, ...data },
  lang,
  app,
  asked,
}: {
  data: ProgressPageData;
  lang: InterfaceLang;
  app: GameApp;
  /** The course the page's address names. */
  asked: string | null;
}) {
  const view: ProgressView = {
    ...data,
    site: {
      lang,
      t: useTranslations(),
      Link: "a",
      SwitchLink,
      practiceHref: (practice) => practiceUrl(app, practice),
      premiumHref: (from) => premiumUrl(app, withCourse(from, asked)),
    },
  };

  return (
    <ProgressParts
      view={view}
      figures={<Figures view={view} reading={progress} />}
      findings={<Found view={view} reading={found} />}
      lanes={<Lanes view={view} reading={progress} />}
      cards={rows && <Cards view={view} reading={rows} />}
    />
  );
}
