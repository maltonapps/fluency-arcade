import { GAME_NAME } from "@fluency-arcade/core/config/game";
import { indexedMetadata } from "@fluency-arcade/web-ui/lib/seo.ts";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { OPERATOR, siteCopy } from "@/config/site";
import { LegalScreen } from "@/features/legal/LegalScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations();

  return indexedMetadata(await siteCopy(), "/terms", t("legal.termsTitle"));
}

/** The Terms of Service. Long prose, so it lives here rather than in the interface text (`src/i18n/`). */
export default function TermsPage() {
  const mail = <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>;

  return (
    <LegalScreen screen="terms" updated="20 December 2026">
      <PlayingTerms mail={mail} />
      <ServiceTerms mail={mail} />
    </LegalScreen>
  );
}

/** Who runs the game, accounts and fair play. */
async function PlayingTerms({ mail }: { mail: ReactNode }) {
  const t = await getTranslations();

  return (
    <>
      <h2>Who runs {GAME_NAME}</h2>
      <p>
        {GAME_NAME} is run by {OPERATOR.name}, an individual based in the United
        Kingdom. Contact: {mail}. By using {GAME_NAME} you agree to these terms.
      </p>

      <h2>Using {GAME_NAME}</h2>
      <p>
        {GAME_NAME} is a free game for practising vocabulary. You can play it as
        a guest, without an account; the daily challenge needs one. Use it for
        your own, personal learning and play.
      </p>

      <h2>Accounts</h2>
      <p>
        An account is optional and keeps your scores and word history. You sign
        in with Google or Apple, or with an email and password. With a provider,
        we never see your password there; with an email and password, we keep
        the password only as a salted hash. Keep access to your sign-in accounts
        and your password safe, since anyone who has them can use your{" "}
        {GAME_NAME} account. What we keep and why is in the{" "}
        <Link href="/privacy">{t("legal.privacyTitle")}</Link>.
      </p>

      <h2>Fair play</h2>
      <p>Don&apos;t:</p>
      <ul>
        <li>
          cheat, such as using scripts or tools to answer for you, or tampering
          with scores;
        </li>
        <li>
          scrape the site, overload it, or try to break into it, its accounts or
          its servers.
        </li>
      </ul>
    </>
  );
}

/** Content, the service, liability, stopping, changes and the law. */
function ServiceTerms({ mail }: { mail: ReactNode }) {
  return (
    <>
      <h2>Our content and credits</h2>
      <p>
        The game, its art and its code belong to {OPERATOR.name}. Some word
        lists and sentences come from sources named in the game&apos;s Credits;
        they stay under their own licences, and those licences apply to them.
      </p>

      <h2>The service</h2>
      <p>
        {GAME_NAME} is free and provided &ldquo;as is&rdquo;, without any
        promise that it will always be available, error-free, or keep every
        feature. We may change or end features, or the service, at any time.
      </p>

      <h2>Liability</h2>
      <p>
        To the extent UK law allows, we are not liable for any loss arising from
        using {GAME_NAME}, including lost scores or data. Nothing in these terms
        limits liability that the law does not allow us to limit.
      </p>

      <h2>Suspending accounts</h2>
      <p>We may suspend or delete accounts that break these terms.</p>

      <h2>Stopping</h2>
      <p>
        You can stop using {GAME_NAME} at any time, and delete your account and
        its data from the account page, or by emailing {mail}.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If these terms change, the new version is posted here with a new date at
        the top. Carrying on playing after a change means you accept it.
      </p>

      <h2>Law</h2>
      <p>
        These terms are governed by the law of England and Wales, and its courts
        settle any dispute.
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: {mail}.</p>
    </>
  );
}
