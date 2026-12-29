import { premiumBack } from "@fluency-arcade/core/features/premium/premiumBack";
import { type Href, useLocalSearchParams } from "expo-router";

import { PremiumPage } from "@/features/premium/PremiumPage";
import { toSite } from "@/features/premium/toSite";
import { WideScreen } from "@/lib/WideScreen";

/** Every path BACK gets is one to open: an address that is no screen shows the not found page. */
const isRoute = (path: string): path is Extract<Href, string> =>
  path.startsWith("/");

/** The premium screen: what premium has, and its plans or the account's own. BACK goes to the page the address names (`?from=`): one of the website's, or when the app opened straight onto it one of the app's. */
export default function Premium() {
  const { from } = useLocalSearchParams<"/premium", { from?: string }>();

  const back = premiumBack(from);

  return (
    <WideScreen frame="wordbook">
      <PremiumPage back={isRoute(back) ? back : "/"} onBack={toSite(from)} />
    </WideScreen>
  );
}
