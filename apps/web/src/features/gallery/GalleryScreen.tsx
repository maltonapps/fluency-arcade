import type { ReactNode } from "react";

import { AreaScreen } from "../hub/AreaScreen";

import g from "@fluency-arcade/web-ui/features/gallery/gallery.module.css";

/**
 * `/wordbook/gallery` (#1292): the gallery under the shared top bar; BACK
 * goes to the Wordbook, which opens it. `children` is the page's frames,
 * from the server: an account's, or a guest's blank ones under the sign-in ask.
 */
export function GalleryScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="gallery">
      <main className={g.body}>{children}</main>
    </AreaScreen>
  );
}
