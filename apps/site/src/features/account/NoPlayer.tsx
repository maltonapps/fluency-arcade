import {
  GuestPrompt,
  MessagePanel,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import type { Visitor } from "./AccountScreen";
import { accountUrl, type GameApp } from "./gameApp";
import { PageFailed } from "./PageFailed";

/** In a page's place when it has no player to show: the load-failed line, or the sign-in message. */
export function NoPlayer({ visitor, app }: { visitor: Visitor; app: GameApp }) {
  if (visitor === "failed") {
    return <PageFailed />;
  }

  return visitor ? null : (
    <MessagePanel>
      <GuestPrompt
        onSignIn={() => {
          window.location.assign(accountUrl(app, "signIn"));
        }}
      />
    </MessagePanel>
  );
}
