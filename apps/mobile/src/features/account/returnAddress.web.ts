import { playLinkQuery } from "@/features/play-link/startLink.web";

import { askedPage } from "./askedPage.web";

/** A page of this app as a full address: a sign-in's callback page can be on the website's address, where a path would stay. */
export const addressOf = (path: string) => `${window.location.origin}${path}`;

/** Where a new account's confirm link, and a provider's page, come back to: the page the player asked for, else the first screen, with the PLAY link they came from. */
export const confirmedAddress = () =>
  addressOf(askedPage() ?? `/${playLinkQuery()}`);
