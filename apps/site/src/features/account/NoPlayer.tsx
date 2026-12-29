import {
  GuestPrompt,
  MessagePanel,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

import type { VisitorRead } from "./accountApi";
import { PageFailed } from "./PageFailed";
import { useOpenSignIn } from "./SignIn";

/** In a page's place when it has no player to show: the load-failed line, or the sign-in message. */
export function NoPlayer({ visitor }: { visitor: VisitorRead }) {
  const openSignIn = useOpenSignIn();

  if (visitor === "failed") {
    return <PageFailed />;
  }

  return visitor ? null : (
    <MessagePanel>
      <GuestPrompt onSignIn={openSignIn} />
    </MessagePanel>
  );
}
