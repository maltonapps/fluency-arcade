import * as Sentry from "@sentry/nextjs";
import { useTranslations } from "next-intl";

import { MenuItem } from "@fluency-arcade/web-ui/components/ui/Menu.tsx";

import { EnvelopeIcon } from "../../components/icons/EnvelopeIcon";

import a from "@fluency-arcade/web-ui/features/account/account.module.css";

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
