import { PREMIUM_ON_SALE } from "@fluency-arcade/core/config/premium";
import { useLocation } from "react-router";

import { GuestMenuButton } from "@fluency-arcade/web-ui/features/account/GuestMenuButton.tsx";
import { PremiumRow } from "@fluency-arcade/web-ui/features/account/MenuRows.tsx";
import { SignInButton } from "@fluency-arcade/web-ui/features/account/SignInButton.tsx";
import { SoundToggle } from "@fluency-arcade/web-ui/features/sound/SoundToggle.tsx";

import type { VisitorRead } from "./accountApi";
import { premiumUrl } from "./gameApp";
import { PlayerMenu } from "./PlayerMenu";
import { useOpenSignIn } from "./SignIn";
import { siteMenu } from "./siteMenu";
import { useFrame } from "./useFrame";

import s from "../../components/screen.module.css";

/** SIGN IN, and on a phone the one button whose menu holds it. */
function GuestCorner() {
  const { app, asked } = useFrame();
  const { pathname, search } = useLocation();
  const openSignIn = useOpenSignIn();

  return (
    <>
      <SignInButton onClick={openSignIn} />
      <GuestMenuButton
        site={siteMenu(app, asked)}
        premium={
          // The API says whether premium shows to a signed-in player only.
          PREMIUM_ON_SALE && (
            <PremiumRow
              Link="a"
              href={premiumUrl(app, `${pathname}${search}`)}
            />
          )
        }
        onOpenSignIn={openSignIn}
      />
    </>
  );
}

/** The top bar's corner: the sound button and the account, or SIGN IN; on a phone the account's one button, whose menu holds SOUND. The sound button alone when who is signed in couldn't be read. */
export function Corner({ visitor }: { visitor: VisitorRead }) {
  const known = visitor !== "failed";

  return (
    <div className={`${s.barCorner} ${known ? s.cornerJoined : ""}`}>
      <SoundToggle className={s.cornerSound} iconClass={s.soundIcon} />
      {known && (
        <>
          <span className={s.cornerDivider} aria-hidden="true" />
          {visitor ? (
            // Another account's menu starts without this one's figures.
            <PlayerMenu key={visitor.id} player={visitor} />
          ) : (
            <GuestCorner />
          )}
        </>
      )}
    </div>
  );
}
