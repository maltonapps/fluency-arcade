import {
  type DailyStatus,
  menuDaily,
} from "@fluency-arcade/core/features/daily/daily";
import { CROWN_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { AccountIcon } from "../../components/icons/AccountIcon.tsx";
import { FlameIcon } from "../../components/icons/FlameIcon.tsx";
import { LanguageIcon } from "../../components/icons/LanguageIcon.tsx";
import { PixelPicture } from "../../components/icons/PixelPicture.tsx";
import { MenuItem } from "../../components/ui/Menu.tsx";
import type { MenuSite } from "./accountSite.ts";
import { LinkedTick } from "./LinkedTick.tsx";

import a from "./account.module.css";

/** One of the account menu's shortcuts: a link row with its icon, name, an optional value and `>`. */
function LinkRow({
  Link,
  href,
  icon,
  name,
  value,
  label,
}: Pick<MenuSite, "Link"> & {
  href: string;
  icon: ReactNode;
  name: string;
  value?: ReactNode;
  /** The row's accessible name, when its value alone doesn't say what it is. */
  label?: string;
}) {
  return (
    <MenuItem asChild>
      <Link href={href} className={a.menuRow} aria-label={label}>
        {icon}
        <span className={a.menuRowName}>{name}</span>
        {value}
        <span aria-hidden="true">&gt;</span>
      </Link>
    </MenuItem>
  );
}

/**
 * DAILY: today's daily challenge with the streak's day, or, once it is done,
 * a disabled row marked DONE that the arrow keys pass over.
 */
export function DailyRow({
  site,
  status,
}: {
  site: MenuSite;
  /** Null when it couldn't be read: the row leads there and says no more. */
  status: DailyStatus | null;
}) {
  const t = useTranslations();
  const daily = status ? menuDaily(status) : { done: false, streak: null };

  if (daily.done) {
    return (
      <MenuItem
        disabled
        className={`${a.menuRow} ${a.menuRowDone}`}
        aria-label={t("account.menu.dailyDoneAria")}
      >
        <FlameIcon className={a.flameIcon} />
        <span className={a.menuRowName}>{t("daily.tag")}</span>
        <span className={a.linked}>
          <LinkedTick />
          {t("account.menu.dailyDone")}
        </span>
      </MenuItem>
    );
  }

  return (
    <LinkRow
      Link={site.Link}
      href={site.dailyHref}
      icon={<FlameIcon className={a.flameIcon} />}
      name={t("daily.tag")}
      value={
        daily.streak === null ? undefined : (
          <span className={a.menuRowValue}>
            {t("daily.day", { n: daily.streak })}
          </span>
        )
      }
    />
  );
}

/** DAILY while today's challenge is still loading: the row's icon and name, not yet a link. */
export function DailyRowFallback() {
  const t = useTranslations();

  return (
    <MenuItem disabled className={a.menuRow}>
      <FlameIcon className={a.flameIcon} />
      <span className={a.menuRowName}>{t("daily.tag")}</span>
      <span aria-hidden="true">&gt;</span>
    </MenuItem>
  );
}

/** PREMIUM: the premium screen, whose BACK comes back to this page. */
export function PremiumRow({
  Link,
  href,
}: Pick<MenuSite, "Link"> & { href: string }) {
  const t = useTranslations();

  return (
    <LinkRow
      Link={Link}
      href={href}
      icon={<PixelPicture rows={CROWN_ART} className={a.premiumIcon} />}
      name={t("premium.title")}
    />
  );
}

/** LANGUAGE: the language step, to change the pack. */
export function LanguageRow({ site }: { site: MenuSite }) {
  const t = useTranslations();

  return (
    <LinkRow
      Link={site.Link}
      href={site.languageHref}
      icon={<LanguageIcon className={a.languageIcon} />}
      name={t("account.menu.language")}
    />
  );
}

/** ACCOUNT: the account page, with the username, sign-in methods and DELETE ACCOUNT. */
export function AccountRow({ site }: { site: MenuSite }) {
  const t = useTranslations();

  return (
    <LinkRow
      Link={site.Link}
      href={site.accountHref}
      icon={<AccountIcon className={a.accountIcon} />}
      name={t("account.menu.account")}
    />
  );
}
