import { AccountPage } from "@/features/account/AccountPage";
import { WideScreen } from "@/lib/WideScreen";

/** The account page: the username, the sign-in methods, NOTIFICATIONS and DELETE ACCOUNT. */
export default function Account() {
  return (
    <WideScreen frame="menu">
      <AccountPage />
    </WideScreen>
  );
}
