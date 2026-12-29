import { GAME_NAME } from "@fluency-arcade/core/config/game";

import { AccountScreen } from "./AccountScreen";
import { PageFailed } from "./PageFailed";

/** A signed-in page whose own read got no answer, as with no connection: its screen, with the load-failed line and RETRY in the page's place. */
export function PageError({
  pageTitle,
  title,
  area,
  back,
  className,
}: {
  /** The document's title. */
  pageTitle: string;
  title: string;
  area?: "stats" | "gallery" | "account";
  back: string;
  /** The page's `<main>`. */
  className: string;
}) {
  return (
    <AccountScreen title={title} area={area} back={back} visitor="failed">
      <title>{`${pageTitle} · ${GAME_NAME}`}</title>
      <main className={className}>
        <PageFailed />
      </main>
    </AccountScreen>
  );
}
