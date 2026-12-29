import { packTiers } from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { offeredTopics } from "@fluency-arcade/core/game/minigames/shared/topicWords";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { Suspense, use } from "react";
import {
  useFetcher,
  useLocation,
  useNavigate,
  useRevalidator,
} from "react-router";

import { signOut } from "@fluency-arcade/web-ui/features/account/accountCalls.ts";
import {
  type MenuStats,
  StatsRows,
} from "@fluency-arcade/web-ui/features/account/AccountMenu.tsx";
import { AccountMenuButton } from "@fluency-arcade/web-ui/features/account/AccountMenuButton.tsx";
import { PremiumRow } from "@fluency-arcade/web-ui/features/account/MenuRows.tsx";
import { useWordbookMemory } from "@fluency-arcade/web-ui/features/wordbook/useWordbookMemory.ts";
import { wordbookHref } from "@fluency-arcade/web-ui/features/wordbook/wordbookUrl.ts";

import type { clientLoader } from "../../routes/menuStats";
import type { Visitor } from "./accountApi";
import { withCourse } from "./courseLink";
import { premiumUrl } from "./gameApp";
import { menuStatsPath, siteMenu } from "./siteMenu";
import { useFrame } from "./useFrame";

/** The WORDBOOK and DAILY rows. WORDBOOK opens it in the search and filters the account last used in the course, which the course's content says are still offered. */
function Rows({
  stats,
  account,
}: {
  stats: MenuStats | null;
  account: string;
}) {
  const { app, asked } = useFrame();
  const pack = use(loadPack(app.packId));
  const place = useWordbookMemory(
    app.packId,
    { tiers: packTiers(pack), topics: offeredTopics(pack, "words") },
    account,
  );

  return (
    <StatsRows
      site={siteMenu(app, asked)}
      stats={stats}
      wordbookHref={withCourse(wordbookHref(place), asked)}
    />
  );
}

/** A signed-in player's corner: the account chip and its menu, whose figures are read as it opens. */
export function PlayerMenu({ player }: { player: Visitor }) {
  const { app, asked } = useFrame();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { revalidate } = useRevalidator();
  const { load, data } = useFetcher<typeof clientLoader>();
  const menu = siteMenu(app, asked);

  return (
    <AccountMenuButton
      site={menu}
      name={player.name}
      statsRows={
        <Suspense
          fallback={
            <StatsRows
              site={menu}
              stats={null}
              wordbookHref={withCourse("/wordbook", asked)}
            />
          }
        >
          <Rows stats={data ?? null} account={player.id} />
        </Suspense>
      }
      premium={
        player.premiumShown && (
          <PremiumRow Link="a" href={premiumUrl(app, `${pathname}${search}`)} />
        )
      }
      onOpen={() => void load(menuStatsPath(app.packId))}
      onSignOut={async () => {
        if (!(await signOut())) {
          return false;
        }

        // Only the course stays in the address, so the next account starts with no search.
        await navigate(withCourse(pathname, asked), { replace: true });
        // The page is read again, as a visitor's.
        await revalidate();

        return true;
      }}
    />
  );
}
