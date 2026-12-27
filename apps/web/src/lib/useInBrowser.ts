import { useSyncExternalStore } from "react";

const stay = () => () => {};

/**
 * Whether the page is hydrated: false on the server and for the first render
 * that must match it, then true; true at once on a screen a link inside the
 * site opens. For what only the browser knows (its calendar, a remembered
 * setting).
 */
export const useInBrowser = (): boolean =>
  useSyncExternalStore(
    stay,
    () => true,
    () => false,
  );
