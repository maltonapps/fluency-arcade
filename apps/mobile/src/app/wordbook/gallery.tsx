import { Redirect } from "expo-router";

import { authClient } from "@/features/account/authClient";
import { GalleryPage } from "@/features/gallery/GalleryPage";
import { useSettings } from "@/features/settings/SettingsProvider";

/** The gallery (#1455) for the chosen language, opened from the Wordbook's GALLERY. */
export default function GalleryRoute() {
  const { packId } = useSettings();
  const userId = authClient.useSession().data?.user.id;

  // No language chosen yet: back to the first screen, which asks for one.
  if (packId == null) {
    return <Redirect href="/" />;
  }

  // Signing out drops the screen from the stack; until then there is no account to show.
  return userId === undefined ? null : (
    <GalleryPage key={`${userId}:${packId}`} packId={packId} userId={userId} />
  );
}
