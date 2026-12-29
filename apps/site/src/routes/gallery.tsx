import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { galleryTopics } from "@fluency-arcade/core/features/gallery/galleryTopics";
import { loadPack } from "@fluency-arcade/core/packs/index";
import { env } from "cloudflare:workers";
import { data } from "react-router";
import { useTranslations } from "use-intl";

import { GuestGallery } from "@fluency-arcade/web-ui/features/gallery/GuestGallery.tsx";

import { AccountScreen } from "../features/account/AccountScreen";
import { withCourse } from "../features/account/courseLink";
import { NoPlayer } from "../features/account/NoPlayer";
import { PageError } from "../features/account/PageError";
import { useFrame } from "../features/account/useFrame";
import { readVisit } from "../features/account/visit";
import { GalleryPage } from "../features/gallery/GalleryPage";
import { readGallery } from "../features/gallery/galleryRead";
import type { Route } from "./+types/gallery";

import g from "@fluency-arcade/web-ui/features/gallery/gallery.module.css";

/** The page runs in the browser too (`root.tsx`). */
export const handle = { scripts: true };

/** The signed-in player's gallery (`/wordbook/gallery`), read from the API as them. */
export async function loader({ request }: Route.LoaderArgs) {
  const { packId, page, visitor, text, headers } = await readVisit(
    request,
    env.API_URL,
    readGallery,
  );

  return data(
    {
      visitor,
      title: `${text.gallery.pageTitle} · ${GAME_NAME}`,
      // A visitor's frames, and how many the skeleton draws: the course's offered topics, nothing met.
      blank: galleryTopics(await loadPack(packId), []),
      topics: page,
    },
    { headers },
  );
}

/** An account's page: kept out of search, but crawlable so the noindex is read, as today's. A page that didn't load gives its own title (`PageError`). */
export const meta: Route.MetaFunction = ({ loaderData }) => [
  ...(loaderData ? [{ title: loaderData.title }] : []),
  { name: "robots", content: "noindex" },
];

export default function Gallery({
  loaderData: { visitor, blank, topics },
}: Route.ComponentProps) {
  const t = useTranslations();
  const { shell, app, asked } = useFrame();

  return (
    <AccountScreen
      title={t("gallery.title")}
      area="gallery"
      back={withCourse("/wordbook", asked)}
      visitor={visitor}
    >
      <main className={g.body}>
        {visitor === null ? (
          <GuestGallery t={t} language={shell.meta.target.name} topics={blank}>
            <NoPlayer visitor={visitor} />
          </GuestGallery>
        ) : (
          <NoPlayer visitor={visitor} />
        )}
        {topics && visitor && visitor !== "failed" && (
          <GalleryPage
            // Another account's, or course's, last visit isn't this one's.
            key={`${visitor.id} ${app.packId}`}
            pack={shell}
            app={app}
            account={visitor.id}
            reading={topics}
            frames={blank.length}
          />
        )}
      </main>
    </AccountScreen>
  );
}

export function ErrorBoundary() {
  const t = useTranslations();

  return (
    <PageError
      pageTitle={t("gallery.pageTitle")}
      title={t("gallery.title")}
      area="gallery"
      back={withCourse("/wordbook", useFrame().asked)}
      className={g.body}
    />
  );
}
