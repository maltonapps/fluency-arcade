import type { Href } from "expo-router";

/** The page a sign-in goes back to; undefined for the first screen, as always on a phone, which opens no addresses (`askedPage.web.ts`). */
export const useAskedPage = (_signedIn: boolean): Href | undefined => undefined;

/** Leaves the page asked for out of the next sign-in. */
export const forgetAskedPage = () => {};
