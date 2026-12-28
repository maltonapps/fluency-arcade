import type { Operator } from "../operator.ts";
import { OperatorMail } from "./OperatorMail.tsx";

/**
 * How long account data is kept and how to delete it. Its anchor is the
 * delete-account URL in the app stores (`apps/mobile/store/privacy.md`), so
 * keep it.
 */
export function RetentionSection({ operator }: { operator: Operator }) {
  return (
    <>
      <h2 id="deleting-your-data">Keeping and deleting your data</h2>
      <p>
        We keep your account data for as long as your account exists. You can
        delete your account and all its data at any time from the account page
        on the website, or in the app from the menu (ACCOUNT, then DELETE
        ACCOUNT). You can also email <OperatorMail operator={operator} /> and we
        will delete it. Deleted data may stay in our database provider&apos;s
        short-term backups until they are overwritten.
      </p>
    </>
  );
}
