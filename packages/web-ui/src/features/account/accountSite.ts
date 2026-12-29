import type {
  ProviderId,
  SignInMethod,
} from "@fluency-arcade/core/features/account/providers";

import type { SiteLink } from "../progress-page/progressSite.ts";

/** Where the browser comes back to from signing in: paths, or full addresses for a site whose sign-in callback can be on another of our addresses. */
export interface SignInReturns {
  /** From a provider's page. */
  provider: string;
  /** From a provider's page when it refuses; without it, Better Auth's own error page shows. */
  refused?: string;
  /** From a new account's confirm link. */
  confirmed: string;
  /** From FORGOT PASSWORD?'s link. */
  reset: string;
  /** Loaded once signed in with email, and where a confirm link sent again leads. Without it the page stays, and that link leads to `/`. */
  signedIn?: string;
}

/** What a website gives the sign-in panel. */
export interface SignInSite {
  Link: SiteLink;
  /** The providers offered, in order. */
  providers: readonly ProviderId[];
  /** Read as a sign-in starts. */
  returns: () => SignInReturns;
}

/** What a website gives the account menu: its links. */
export interface MenuSite {
  Link: SiteLink;
  dailyHref: string;
  languageHref: string;
  accountHref: string;
}

/** The account, as the account page shows it. */
export interface AccountDetails {
  id: string;
  username: string;
  email: string;
  /** The linked sign-in methods, email and password last. */
  methods: SignInMethod[];
}
