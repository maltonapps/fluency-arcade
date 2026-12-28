import { useRevalidator } from "react-router";

import {
  LoadFailed,
  MessagePanel,
} from "@fluency-arcade/web-ui/features/wordbook/Messages.tsx";

/** A part of a signed-in page didn't load: today's load-failed line, whose RETRY reads the page again and leaves the rest as it is. `inCard`, a card already frames it. */
export function PageFailed({ inCard = false }: { inCard?: boolean }) {
  const { revalidate } = useRevalidator();
  const failed = (
    <LoadFailed
      onRetry={() => {
        void revalidate();
      }}
    />
  );

  return inCard ? failed : <MessagePanel>{failed}</MessagePanel>;
}
