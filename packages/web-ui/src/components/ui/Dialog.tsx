"use client";

import { type ComponentProps, lazy, Suspense } from "react";

const DialogPanel = lazy(async () => ({
  default: (await import("./DialogPanel.tsx")).DialogPanel,
}));

/**
 * A modal panel, open while mounted (`DialogPanel` has the details). Its code,
 * Radix's dialog included, is fetched the first time a dialog opens, so pages
 * don't load it up front. It has a Suspense boundary of its own:
 * without one, the first open would suspend the page's boundary, hiding the
 * screen behind its skeleton (and running its layout-effect cleanups) while
 * the code arrives.
 */
export function Dialog(props: ComponentProps<typeof DialogPanel>) {
  return (
    <Suspense fallback={null}>
      <DialogPanel {...props} />
    </Suspense>
  );
}
