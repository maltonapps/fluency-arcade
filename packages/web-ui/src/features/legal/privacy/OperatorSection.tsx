import { GAME_NAME } from "@fluency-arcade/core/config/game";

import type { Operator } from "../operator.ts";
import { OperatorMail } from "./OperatorMail.tsx";

/** Who the data controller is and which law applies. */
export function OperatorSection({ operator }: { operator: Operator }) {
  return (
    <>
      <h2>Who runs {GAME_NAME}</h2>
      <p>
        {GAME_NAME} is run by {operator.name}, an individual based in the United
        Kingdom, who is the data controller for the personal data described
        here. Contact: <OperatorMail operator={operator} />. UK data protection
        law applies, including the UK GDPR.
      </p>
    </>
  );
}
