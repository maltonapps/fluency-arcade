import { useTranslations } from "use-intl";

import { Button } from "../../components/ui/Button.tsx";

import a from "./account.module.css";

/** A guest's top bar corner from tablet up: SIGN IN, beside the sound button. */
export function SignInButton({ onClick }: { onClick: () => void }) {
  const t = useTranslations();

  return (
    <Button
      variant="outlined"
      className={a.signIn}
      aria-label={t("account.signInAria")}
      onClick={onClick}
    >
      {t("account.signIn")}
    </Button>
  );
}
