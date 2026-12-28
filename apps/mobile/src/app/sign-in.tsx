import { SignIn } from "@/features/account/SignIn";
import { WideScreen } from "@/lib/WideScreen";

/** Sign-in: where a signed-out player lands once a language is chosen, with BACK to the language step. */
export default function SignInScreen() {
  return (
    <WideScreen frame="menu">
      <SignIn />
    </WideScreen>
  );
}
