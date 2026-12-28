import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

import { LockedPart } from "@fluency-arcade/web-ui/features/premium/LockedPart.tsx";

/** `LockedPart` on this site. */
export function LockedLink(
  props: Omit<ComponentProps<typeof LockedPart>, "site">,
) {
  const t = useTranslations();

  return <LockedPart site={{ t, Link, premiumHref }} {...props} />;
}
