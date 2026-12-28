import type { ReactNode } from "react";

import { AreaScreen } from "../hub/AreaScreen";
import { AccountGate } from "../wordbook/AccountGate";

import p from "@fluency-arcade/web-ui/features/progress-page/progress.module.css";

/**
 * `/wordbook/progress`: the Progress page under the shared top bar; BACK
 * goes to the Wordbook. `children` is the page the URL names, from the
 * server; a guest is asked to sign in instead.
 */
export function ProgressScreen({ children }: { children: ReactNode }) {
  return (
    <AreaScreen screen="progress">
      <main className={p.body}>
        <AccountGate>{children}</AccountGate>
      </main>
    </AreaScreen>
  );
}
