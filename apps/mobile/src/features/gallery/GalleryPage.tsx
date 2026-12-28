import { seenKey } from "@fluency-arcade/core/features/gallery/seenPaint";
import { getPackShell, loadPack } from "@fluency-arcade/core/packs/index";
import { useQuery } from "@tanstack/react-query";
import { Suspense, use, useState } from "react";
import { PixelRatio, ScrollView, View } from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { unanswered } from "@/features/account/readLimit";
import { LoadFailed } from "@/features/wordbook/Messages";
import { Panel } from "@/features/wordbook/Panel";
import { wordbookQuery } from "@/features/wordbook/wordbookQueries";
import { wordbookStyles } from "@/features/wordbook/wordbookStyles";
import { useScreenSize } from "@/lib/useScreenSize";
import { colors } from "@/theme/theme";

import { bookTopics } from "./bookTopics";
import { GalleryFrames } from "./GalleryFrames";
import { type GalleryLayout, galleryLayout } from "./galleryLayout";
import { GallerySkeleton } from "./GallerySkeleton";
import { storedSeen } from "./storedSeen";

/** The frames once the pack's words, the last visit's paint and the Wordbook are read: blank ones until then, the load-failed line with TRY AGAIN if the read fails. */
function Frames({
  packId,
  storeKey,
  stored,
  language,
  layout,
}: {
  packId: string;
  storeKey: string;
  stored: Promise<string | null>;
  language: string;
  layout: GalleryLayout;
}) {
  const pack = use(loadPack(packId));
  const raw = use(stored);
  const { data, refetch, isError, isPaused } = useQuery(wordbookQuery(packId));

  if (data) {
    return (
      <GalleryFrames
        topics={bookTopics(pack, data.book.groups)}
        language={language}
        layout={layout}
        storeKey={storeKey}
        raw={raw}
      />
    );
  }

  return unanswered({ isError, isPaused }) ? (
    <Panel>
      <LoadFailed onRetry={() => void refetch()} />
    </Panel>
  ) : (
    <GallerySkeleton language={language} layout={layout} />
  );
}

/**
 * The gallery (#1455), the web's at a phone's width: BACK to the Wordbook,
 * which opens it, and the title in the top bar over the frames, in one
 * scroll. What the phone stored at the last visit is read once, as the
 * screen opens, and held until it is left: study mode over it only covers
 * it, so each `+n` is still there on the way back.
 */
export function GalleryPage({
  packId,
  userId,
}: {
  packId: string;
  userId: string;
}) {
  const t = useTranslations();
  const { width } = useScreenSize();
  const storeKey = seenKey(userId, packId);
  const [stored] = useState(() => storedSeen(storeKey));
  const shared = {
    language: getPackShell(packId).meta.target.name,
    layout: galleryLayout({ width, scale: PixelRatio.get() }),
  };

  return (
    <Screen>
      <ScrollView>
        <View style={wordbookStyles.page}>
          <AreaHeader
            title={t("gallery.title")}
            strip={colors.player}
            back="/wordbook"
            sound={false}
          />
          <Suspense fallback={<GallerySkeleton {...shared} />}>
            <Frames
              packId={packId}
              storeKey={storeKey}
              stored={stored}
              {...shared}
            />
          </Suspense>
        </View>
      </ScrollView>
    </Screen>
  );
}
