import { GAME_NAME } from "@fluency-arcade/core/config/game";

/** Why there is no cookie banner: only strictly necessary cookies, the language and sign-in ones. */
export function CookiesSection() {
  return (
    <>
      <h2>Cookies</h2>
      <p>
        {GAME_NAME} uses only strictly necessary cookies: one that holds the
        language you chose (kept for a year, so the game opens in it), the
        sign-in session cookie, and short-lived cookies that secure the sign-in
        itself. Guests get only the language one, once they pick a language. The
        page statistics set no cookies, and there are no advertising cookies, so
        there is no cookie banner. This policy will be updated before any
        advertising is added.
      </p>
    </>
  );
}
