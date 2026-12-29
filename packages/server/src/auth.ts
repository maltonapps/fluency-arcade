import { expo } from "@better-auth/expo";
import { PROVIDERS } from "@fluency-arcade/core/features/account/providers";
import {
  ANOTHER_ACCOUNT,
  PLAYED_AS_HEADER,
} from "@fluency-arcade/core/lib/playedAsHeader";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api";

import { getDb } from "./db.ts";
import {
  sendConfirmEmail,
  sendExistingEmail,
  sendResetEmail,
} from "./email.ts";
import { nameInErrorReports } from "./errorReports.ts";
import { giveUsername } from "./features/account/usernameStore.ts";
import { ANOTHER_ACCOUNT_BODY, madeAsAnother } from "./playedAs.ts";
import * as schema from "./schema.ts";
import { socialProviders } from "./socialProviders.ts";

/** The mobile app's deep link scheme (`scheme` in `apps/mobile/app.json`). */
const APP_SCHEME = "fluencyarcade://";

/** Where Apple's sign-in page posts back from. */
const APPLE_ORIGIN = "https://appleid.apple.com";

type Host = {
  /** The header that carries the visitor's address, which repeated sign-in tries are counted by. */
  addressHeader: string;
  /** The secret sessions are signed with; throws when there is none. */
  secret: () => string;
  /** Counts one request of `key` (a visitor at one address of ours) against a limit of `max` in `window` seconds, where every copy of the server sees it. */
  countRequest: (
    key: string,
    limit: { max: number; window: number },
  ) => Promise<{ allowed: boolean; retryAfter: number | null }>;
  /** Finishes work the answer doesn't wait for, such as sending an email. */
  afterAnswer: (work: Promise<unknown>) => void;
};

let host: Host | undefined;

/**
 * Called once as a server starts that isn't Next.js. Better Auth limits
 * sign-in tries and hides its error page only where `NODE_ENV` says
 * production, which Next.js sets as it runs and other hosts may not: here
 * both are on whatever it says, and a missing secret is refused. Its own
 * public secret, set by hand, is still refused only in production.
 */
export function setUpAuth(options: Host) {
  host = options;
}

/**
 * With a parent domain set (`AUTH_COOKIE_DOMAIN`), one sign-in covers all our
 * sites under it (#1521). The session's cookies then have names of their
 * own: a browser may still hold the older ones, for one site only, and would
 * send both under one name, so it could be one account here and another
 * there, or signed in after signing out. The older ones are never read, so
 * everyone signs in once more. The names still start and read as the
 * installed phone apps expect of Better Auth's.
 */
function sharedCookies() {
  const domain = process.env.AUTH_COOKIE_DOMAIN;

  return (
    domain && {
      crossSubDomainCookies: { enabled: true, domain },
      cookies: {
        session_token: { name: "better-auth.session_token_shared" },
        session_data: { name: "better-auth.session_data_shared" },
      },
    }
  );
}

/** Better Auth's own changes to an account, asked for on the account page. */
const ACCOUNT_CHANGES = ["/delete-user", "/link-social", "/unlink-account"];

/**
 * Refuses one of them made as another account than the one signed in, which
 * can have changed in another tab since the page opened (#1566). In the
 * request that makes the change, so nothing can change in between. The
 * session is read past its copy in the cookie, as deleting and linking do.
 * Better Auth gives none too when that read fails, so none is refused here:
 * the endpoint would read it again, and could find the other account's.
 */
const refuseAnotherAccount = createAuthMiddleware(async (ctx) => {
  if (
    !ACCOUNT_CHANGES.includes(ctx.path) ||
    !ctx.headers?.has(PLAYED_AS_HEADER)
  ) {
    return;
  }

  const session = await getSessionFromCtx(ctx, { disableCookieCache: true });

  if (!session) {
    throw APIError.from("UNAUTHORIZED", {
      message: "Unauthorized",
      code: "UNAUTHORIZED",
    });
  }

  if (madeAsAnother(session.user.id, ctx.headers)) {
    throw new APIError(ANOTHER_ACCOUNT, ANOTHER_ACCOUNT_BODY);
  }
});

function create() {
  return betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    socialProviders: socialProviders(),
    // Email and password (#699): the email must be confirmed before the
    // first sign-in, so nobody can claim someone else's email and then be
    // joined to their Google account. Signing in before confirming sends the
    // link again. A sign-up with an email that has an account answers like
    // any other (nobody learns which emails have one) and tells its owner
    // instead. A reset adds a password to an account that has none.
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: sendResetEmail,
      onExistingUserSignUp: sendExistingEmail,
    },
    // The confirm link signs in and returns to the callback page (the hub).
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      sendVerificationEmail: sendConfirmEmail,
    },
    // The mobile app signs in through Better Auth's Expo plugin: the provider's
    // page opens in the system browser sheet and comes back to the app's
    // scheme, and the app sends the same session cookie from its secure
    // store (ADR 0006). The OAuth callback stays this server's.
    plugins: [expo()],
    // Apple returns to the callback with a form POST from its own origin
    // (`form_post`), which Better Auth refuses unless that origin is trusted.
    // Our other sites are added by Better Auth's own setting,
    // `BETTER_AUTH_TRUSTED_ORIGINS`.
    trustedOrigins: [APP_SCHEME, APPLE_ORIGIN],
    ...(host && {
      secret: host.secret(),
      rateLimit: {
        enabled: true,
        customStorage: { consume: host.countRequest },
      },
      onAPIError: { errorURL: "/" },
    }),
    advanced: {
      ...sharedCookies(),
      ...(host && {
        ipAddress: { ipAddressHeaders: [host.addressHeader] },
        backgroundTasks: { handler: host.afterAnswer },
      }),
    },
    // Session reads trust a signed copy of the session in a cookie for up to
    // 5 minutes instead of asking the database each time, so a revoked
    // session can last that long on a device (#238).
    session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
    // Signing in with a second provider that has the same verified email
    // joins the existing account instead of making a new one. A signed-in
    // player can also link a provider with a different email from the account
    // menu; one that already has its own user is refused (ADR 0006).
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: [...PROVIDERS],
        allowDifferentEmails: true,
      },
    },
    hooks: { before: refuseAnotherAccount },
    // A player deletes their own account from the account page. Its rows go
    // with it by cascade. Better Auth's fresh-session check stays on: a
    // session over a day old signs in again before deleting.
    user: {
      // The username: given at sign-up by the hook below and changed through
      // our own server action (its rules), never by Better Auth's endpoints.
      // The player language (I SPEAK), which the mobile app reads from the
      // session; changed the same way (`changePlayerLangOf`).
      additionalFields: {
        username: { type: "string", required: false, input: false },
        playerLang: { type: "string", required: false, input: false },
      },
      deleteUser: { enabled: true },
    },
    // Every new account is given a username made from its name (#364),
    // just after its row is made: the conditional update retries on a clash,
    // so two sign-ups drawing the same name can't fail.
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            try {
              await giveUsername(user.id, user.name);
            } catch (error) {
              // Sign-up still succeeds; the account's first read gives it one instead.
              console.error("No username at sign-up", error);
            }
          },
        },
      },
    },
  });
}

type Auth = ReturnType<typeof create>;

let instance: Auth | undefined;

/** Better Auth, created on first use so builds don't need the database. */
export function getAuth() {
  instance ??= create();

  return instance;
}

/** The signed-in user's id for a request, or null for a guest. The request's error reports carry it (ADR 0020). */
export async function currentUserId({
  headers,
}: Pick<Request, "headers">): Promise<string | null> {
  const session = await getAuth().api.getSession({ headers });
  const id = session?.user.id ?? null;

  nameInErrorReports(id);

  return id;
}
