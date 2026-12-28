import { premiumOnSale } from "../../premium/server/data/premium";

import "server-only";

/** Everything an account keeps, table by table (`src/server/schema.ts`). */
export function AccountDataSection() {
  return (
    <>
      <h2>What we keep when you sign in</h2>
      <p>
        Signing in is optional on the website and needed in the app. When you
        sign in with Google or Apple, or with an email and password, we keep:
      </p>
      <ul>
        <li>
          <strong>Your profile:</strong> your name, email address (and whether
          the provider has verified it) and the address of your profile picture,
          as the provider gives them, and the username you choose.
        </li>
        <li>
          <strong>Your sign-in accounts:</strong> for each provider you sign in
          or link with, its id for your account, the access, refresh and ID
          tokens it issues with their expiry times, and the permissions (scopes)
          you granted. If you sign in with an email and password, we keep your
          password only as a salted hash, never the password itself.
        </li>
        <li>
          <strong>Your sessions:</strong> a session token kept in a cookie (in
          the app, in the device&apos;s secure store), its expiry, and the IP
          address and browser or app user agent you signed in from. During
          sign-in we also keep short-lived checks that expire within minutes,
          and a password reset link&apos;s code, which expires within an hour.
        </li>
        <li>
          <strong>Your game data:</strong> your best score for each language and
          minigame; your daily challenge streak; each word lesson you finish
          (language, topic, lesson number and when we added it);{" "}
          {premiumOnSale() &&
            "each daily training you start (its day, its words and which you got right); "}
          each game you finish or leave part-way (language, minigame, direction,
          whether you played alone or in story mode and, for a story game, which
          scene, score, stage reached, rounds, start and end time); each round
          in it (the word or sentence asked, whether you were right, wrong or
          out of time, the answer you gave, how long you took and, for a
          flashcard in study mode, the rating you gave it: again, hard, good or
          easy); and totals for each word and sentence (right, wrong and
          timed-out counts, how many you&apos;ve got right in a row, when you
          first and last saw it and last missed it), which make your Wordbook
          and missed-word practice.
        </li>
      </ul>
      <p>
        Your answers also move each word&apos;s difficulty rating in its
        language pack. These ratings are shared by all players and belong to no
        account, so nothing in them points back to you.
      </p>
    </>
  );
}
