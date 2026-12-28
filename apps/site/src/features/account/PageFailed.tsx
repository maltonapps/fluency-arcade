import { useRevalidator } from "react-router";

import {
  LoadFailed,
  MessagePanel,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

/** A part of a signed-in page didn't load: today's load-failed line, whose RETRY reads the whole page again, as today's does, with what it shows left up meanwhile. `inCard`, a card already frames it. */
export function PageFailed({ inCard = false }: { inCard?: boolean }) {
  const { revalidate, state } = useRevalidator();
  const failed = (
    <LoadFailed
      retrying={state === "loading"}
      onRetry={() => {
        void revalidate();
      }}
    />
  );

  return inCard ? failed : <MessagePanel>{failed}</MessagePanel>;
}
