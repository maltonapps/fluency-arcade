import type { ComponentProps } from "react";

import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { AccountInitial } from "./AccountInitial";

import a from "./account.module.css";

/**
 * The account menu's trigger: the account's initial, name and a caret. The
 * menu hands it its open props and ref, which go on to the button.
 */
export function AccountChip({
  name,
  ...props
}: Omit<ComponentProps<"button">, "type"> & {
  name: string;
}) {
  return (
    <Button variant="outlined" className={a.chip} {...props}>
      <AccountInitial name={name} />
      <span className={a.chipName}>{name.toUpperCase()}</span>
      <svg
        className={a.caret}
        viewBox="0 0 5 3"
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path fill="currentColor" d="M0 0h5v1h-5zM1 1h3v1h-3zM2 2h1v1h-1z" />
      </svg>
    </Button>
  );
}
