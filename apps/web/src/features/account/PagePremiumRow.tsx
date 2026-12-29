import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { PremiumRow } from "@fluency-arcade/web-ui/features/account/MenuRows.tsx";

import { useScreenAccount } from "../../components/ScreenAccount";

/** The menus' PREMIUM row, whose BACK comes back to this page. Not there until premium is on sale (ADR 0040). */
export function PagePremiumRow() {
  const { premiumShown } = useScreenAccount();
  const pathname = usePathname();
  const query = useSearchParams().toString();

  if (!premiumShown) {
    return null;
  }

  return (
    <PremiumRow
      Link={Link}
      href={premiumHref(query ? `${pathname}?${query}` : pathname)}
    />
  );
}
