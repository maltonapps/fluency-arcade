import type { ComponentProps, ReactNode } from "react";

import u from "@fluency-arcade/web-ui/components/ui/ui.module.css";

/**
 * A native `<select>` in the toggles' look: one box, the chosen value gold,
 * with a pixel caret. Its wrapper draws the focus corners. With a `face`
 * (PRACTISE's rows, #1415) the wrapper takes `className` and shows that
 * instead, the browser's select lying unseen over all of it, so pressing
 * anywhere on it opens the list.
 */
export function Select({
  face,
  className,
  ...props
}: ComponentProps<"select"> & { face?: ReactNode }) {
  if (face !== undefined) {
    return (
      <span data-focus-field className={className}>
        {face}
        <select className={u.selectOver} {...props} />
      </span>
    );
  }

  return (
    <span data-focus-field className={u.select}>
      <select className={u.selectBox} {...props} />
    </span>
  );
}
