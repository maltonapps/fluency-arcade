import { useTranslations } from "next-intl";

import { LockIcon } from "@fluency-arcade/web-ui/components/icons/LockIcon.tsx";

import n from "../../components/nav.module.css";

/** The padlock in the chevron's place on a TRAINING card that START won't play. */
export function TrainingLock() {
  const t = useTranslations("training");

  return (
    <span role="img" aria-label={t("locked")} className={n.cardLock}>
      <LockIcon />
    </span>
  );
}
