import { GAME_NAME } from "@fluency-arcade/core/config/game";

/**
 * What the mobile app keeps on the device and how it signs in, checked
 * against `apps/mobile` (`deviceSettings.ts`, `heldLessons.ts`, `authClient.ts`,
 * `signInButtons.ts`, expo-speech's callers and the audio plugin's settings in
 * `app.json`).
 */
export function MobileAppSection() {
  return (
    <>
      <h2>The mobile app</h2>
      <p>
        Unlike the website, the {GAME_NAME} app needs an account: you sign in
        before you play, and it keeps the same account data as signing in on the
        web, listed below.
      </p>
      <ul>
        <li>
          <strong>Signing in:</strong> with Apple, through Apple&apos;s own
          sign-in sheet on iPhone or Apple&apos;s sign-in page on Android; with
          Google, through Google&apos;s own sign-in; or with an email and
          password. Each provider gives the game only what is listed for it
          under Google user data.
        </li>
        <li>
          <strong>On your device:</strong> the app keeps your settings (sound,
          language, difficulty and the like) in the device&apos;s app storage,
          and your sign-in session, with a copy of your account&apos;s profile,
          in the device&apos;s secure store (the Keychain on iPhone,
          Keystore-backed storage on Android). Signing out removes the session.
          A word lesson you finish is kept in the app storage only until it is
          added to your account; one that could not be sent stays there, under
          your account&apos;s id, until you open LESSONS or finish a lesson
          signed in to that account again, or until you delete the account in
          the app. Lessons an older version of the app kept have no id: they are
          added to the next account that opens LESSONS or finishes a lesson on
          the device. Deleting the app removes all of this, except that iPhone
          may keep Keychain items after an app is deleted; the session stops
          working within a week of the last time you opened the app.
        </li>
        <li>
          <strong>Speech:</strong> when the app says a word aloud (in Listening,
          Ticket office and the speaker buttons), it uses your device&apos;s own
          voices, and what the device&apos;s speech engine does is under its
          maker&apos;s terms. The game sends no audio anywhere and records
          nothing: it never asks for the microphone.
        </li>
      </ul>
    </>
  );
}
