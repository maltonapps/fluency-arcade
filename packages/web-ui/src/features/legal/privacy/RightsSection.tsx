import type { Operator } from "../operator.ts";
import { OperatorMail } from "./OperatorMail.tsx";

const ICO_COMPLAINTS = "https://ico.org.uk/make-a-complaint/";

/** The player's UK GDPR rights and where to complain. */
export function RightsSection({ operator }: { operator: Operator }) {
  return (
    <>
      <h2>Your rights</h2>
      <p>Under the UK GDPR you can ask us to:</p>
      <ul>
        <li>
          give you a copy of your data (access), including in a reusable format
          (portability);
        </li>
        <li>correct data that is wrong;</li>
        <li>delete your data;</li>
        <li>stop or limit using it (objection and restriction).</li>
      </ul>
      <p>
        Email <OperatorMail operator={operator} /> and we will reply within one
        month. If you are unhappy with how we handle your data, you can complain
        to the Information Commissioner&apos;s Office (
        <a href={ICO_COMPLAINTS}>ico.org.uk</a>).
      </p>
    </>
  );
}
