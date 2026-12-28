import type { Operator } from "../operator.ts";

/** The operator's email as a mail link: the policy's one contact point. */
export function OperatorMail({ operator }: { operator: Operator }) {
  return <a href={`mailto:${operator.email}`}>{operator.email}</a>;
}
