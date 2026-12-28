import {
  type DailyStatus,
  menuDaily,
} from "@fluency-arcade/core/features/daily/daily";
import { CROWN_ART } from "@fluency-arcade/core/features/premium/premiumArt";
import { premiumHref } from "@fluency-arcade/core/features/premium/premiumBack";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { AccountIcon } from "../../components/icons/AccountIcon";
import { EnvelopeIcon } from "../../components/icons/EnvelopeIcon";
import { FlameIcon } from "../../components/icons/FlameIcon";
import { LanguageIcon } from "../../components/icons/LanguageIcon";
import { PixelPicture } from "../../components/icons/PixelPicture";
import { useScreenAccount } from "../../components/ScreenAccount";
import { MenuItem } from "../../components/ui/Menu";
import { LinkedTick } from "./LinkedTick";

import a from "./account.module.css";

/** One of the account menu's shortcuts: a link row with its icon, name, an optional value and `>`. */
function LinkRow({
  href,
  icon,
  name,
  value,
  label,
}: {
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
export function DailyRow({ status }: { status: DailyStatus }) {
  const t = useTranslations();
  const daily = menuDaily(status);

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
      href="/daily"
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

/** PREMIUM: the premium screen, whose BACK comes back to this page. Not there until premium is on sale (ADR 0040). */
export function PremiumRow() {
  const t = useTranslations();
  const { premiumShown } = useScreenAccount();
  const pathname = usePathname();
  const query = useSearchParams().toString();

  if (!premiumShown) {
    return null;
  }

  return (
    <LinkRow
      href={premiumHref(query ? `${pathname}?${query}` : pathname)}
      icon={<PixelPicture rows={CROWN_ART} className={a.premiumIcon} />}
      name={t("premium.title")}
    />
  );
}

/** LANGUAGE: the language step, to change the pack. */
export function LanguageRow() {
  const t = useTranslations();

  return (
    <LinkRow
      href="/language"
      icon={<LanguageIcon className={a.languageIcon} />}
      name={t("account.menu.language")}
    />
  );
}

/** ACCOUNT: the account page, with the username, sign-in methods and DELETE ACCOUNT. */
export function AccountRow() {
  const t = useTranslations();

  return (
    <LinkRow
      href="/account"
      icon={<AccountIcon className={a.accountIcon} />}
      name={t("account.menu.account")}
    />
  );
}

/**
 * Opens Sentry's feedback form, removed again once it closes (Sentry's
 * own-button example). The menu item that opened it is gone by then, so
 * closing it (CANCEL, Escape) puts focus back through `onClose`, unless the
 * player has already moved it. A sent form closes 5s after its thanks
 * message, when the player has moved on, so it leaves focus alone.
 */
async function openFeedback(
  feedback: NonNullable<ReturnType<typeof Sentry.getFeedback>>,
  onClose: () => void,
) {
  const form = await feedback.createForm({
    onFormClose: () => {
      form.removeFromDom();

      if (document.activeElement === document.body) {
        onClose();
      }
    },
    onFormSubmitted: () => form.removeFromDom(),
  });

  form.appendToDom();
  form.open();
}

/**
 * SEND FEEDBACK: Sentry's User Feedback form (ADR 0020). Not there when
 * Sentry is off (no DSN), as it would have nowhere to send.
 */
export function FeedbackRow({ onClose }: { onClose: () => void }) {
  const t = useTranslations();
  const feedback = Sentry.getFeedback();

  if (!feedback) {
    return null;
  }

  return (
    <MenuItem
      className={a.menuRow}
      onSelect={() => void openFeedback(feedback, onClose)}
    >
      <EnvelopeIcon className={a.feedbackIcon} />
      <span className={a.menuRowName}>{t("account.menu.feedback")}</span>
      <span aria-hidden="true">&gt;</span>
    </MenuItem>
  );
}
