import { GAME_NAME } from "@fluency-arcade/core/config/game";

import type { Operator } from "../operator.ts";
import { OperatorMail } from "./OperatorMail.tsx";

/** The minimum age for an account. */
export function ChildrenSection({ operator }: { operator: Operator }) {
  return (
    <>
      <h2>Children</h2>
      <p>
        {GAME_NAME} is not directed at children under 13, and they should not
        create an account. If you think a child under 13 has signed in, email{" "}
        <OperatorMail operator={operator} /> and we will delete the account.
      </p>
    </>
  );
}
