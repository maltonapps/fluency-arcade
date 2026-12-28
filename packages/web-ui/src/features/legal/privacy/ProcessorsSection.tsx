const EXPO_PRIVACY = "https://expo.dev/privacy";
const GOOGLE_PRIVACY = "https://policies.google.com/privacy";

/** The services that see player data, and the transfers outside the UK. */
export function ProcessorsSection() {
  return (
    <>
      <h2>Who processes it</h2>
      <ul>
        <li>
          <strong>Vercel</strong> hosts the site and runs its servers. Like any
          web host, it sees your IP address when your browser loads a page.
        </li>
        <li>
          <strong>Vercel Speed Insights and Web Analytics</strong> count page
          views and measure how fast pages load. They are anonymous and set no
          cookies.
        </li>
        <li>
          <strong>Sentry</strong> receives a report when the game hits an error:
          what went wrong, the page and your browser or, in the app, the
          app&apos;s version and your device&apos;s model and system. If you are
          signed in, the report carries your account&apos;s id and no other
          personal data: no IP address, name, email or anything you typed.
          Feedback you send from the account menu goes to Sentry too: your
          message, a screenshot if you add one, the page and your account&apos;s
          id.
        </li>
        <li>
          <strong>Expo</strong> (<a href={EXPO_PRIVACY}>privacy policy</a>)
          delivers the app&apos;s content updates. When the app asks for one,
          the request carries a random id for the install, the app&apos;s
          version and, after a launch that failed, its error, and Expo sees your
          IP address.
        </li>
        <li>
          <strong>Google</strong> (<a href={GOOGLE_PRIVACY}>privacy policy</a>)
          makes Google Sign-In, the library that shows the sign-in sheet when
          you sign in with Google in the iPhone app. Google declares that it may
          collect, linked to you and not for tracking, your name, email address
          and phone number, a user id and a device id, your IP address (from
          which Google may estimate your general location, to prevent fraud) and
          data on how you use the sign-in, partly for Google&apos;s own
          analytics. The game itself gets only what is listed under Google user
          data.
        </li>
        <li>
          <strong>Neon</strong> hosts the database that holds everything listed
          above.
        </li>
        <li>
          <strong>Resend</strong> sends the emails of email and password sign-in
          (confirming your email, resetting your password), so it sees your
          email address and the email&apos;s text.
        </li>
        <li>
          <strong>Google Fonts</strong> serves the font for each language&apos;s
          words, so Google sees your IP address and browser when the font loads.
        </li>
      </ul>
      <p>
        These providers may process data outside the United Kingdom, under the
        safeguards UK law requires for such transfers. When you sign in, you
        also use Google or Apple under their own privacy policies.
      </p>
    </>
  );
}
