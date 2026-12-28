import { GAME_NAME } from "@fluency-arcade/core/config/game";

const GOOGLE_USER_DATA_POLICY =
  "https://developers.google.com/terms/api-services-user-data-policy";

/** The Limited Use disclosure Google's OAuth review asks for, plus Apple. */
export function GoogleDataSection() {
  return (
    <>
      <h2>Google user data</h2>
      <p>
        When you sign in with Google, {GAME_NAME} asks only for the basic
        profile scopes: openid, email and profile. We use what Google gives us
        (your name, email address and profile picture) only to create your
        account, sign you in and show your name and picture in the game. We
        don&apos;t call any other Google API with your tokens.
      </p>
      <p>
        Your Google user data is never sold, never used for advertising, and
        never shared with anyone except the hosting and database providers
        listed below, which process it only to run {GAME_NAME}.
      </p>
      <p>
        {GAME_NAME}&apos;s use and transfer of information received from Google
        APIs adheres to the{" "}
        <a href={GOOGLE_USER_DATA_POLICY}>
          Google API Services User Data Policy
        </a>
        , including the Limited Use requirements.
      </p>
      <p>
        Apple sign-in asks for your name, which Apple sends only the first time
        you sign in, and your email address, or a relay address from Apple if
        you choose to hide your email. These are used in the same way, and only
        for the same purposes.
      </p>
    </>
  );
}
