import { useTranslations } from "next-intl";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import styles from "./enterButton.module.css";

/** ENTER beside a typed answer (Wordbies', Dance-off's): sends the answer as the Enter key does, and leaves focus in the input so typing carries on. */
export function EnterButton({
  disabled,
  onPress,
  className = "",
}: {
  disabled: boolean;
  onPress: () => void;
  /** The place a game gives it in its own layout. */
  className?: string;
}) {
  const t = useTranslations();

  return (
    <Button
      variant="outlined"
      className={`${styles.enterKey} ${className}`}
      aria-label={t("wordbies.enterAria")}
      disabled={disabled}
      onMouseDown={(e) => {
        e.preventDefault();
      }}
      onClick={onPress}
    >
      {t("wordbies.enterKey")}
    </Button>
  );
}
