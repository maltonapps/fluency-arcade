import type { Href } from "expo-router";
import { useEffect } from "react";

import { pageToReturnTo } from "./pageToReturnTo";

/** A page's address is a route to Expo Router; an unknown one gets the 404 page. */
const isRoute = (page: string | null): page is Extract<Href, string> =>
  page !== null;

const opened = pageToReturnTo(window.location);

/** The page this one was opened at, until it is forgotten. */
let asked = isRoute(opened) ? opened : null;

/** The page asked for, for a sign-in that leaves the app and comes back to it; null for the first screen. */
export const askedPage = () => asked;

/** Leaves the page asked for out of the next sign-in: its address is no screen. */
export const forgetAskedPage = () => {
  asked = null;
};

/** The page a sign-in goes back to; undefined for the first screen. Once: signing in again after signing out starts at the first screen. */
export function useAskedPage(signedIn: boolean): Href | undefined {
  useEffect(() => (signedIn ? forgetAskedPage : undefined), [signedIn]);

  return asked ?? undefined;
}
