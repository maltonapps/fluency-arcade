"use client";

import { Dialog as Radix } from "radix-ui";
import { type ReactNode, type RefObject, useEffect, useRef } from "react";

import { playSound } from "../../features/sound/sound.ts";
import { Button } from "./Button.tsx";
import { usePortalContainer } from "./PortalRoot.tsx";

import u from "./ui.module.css";

/**
 * A modal panel, open while mounted (callers use `Dialog`, which loads this
 * module on first open). Escape, a click outside and the ×
 * button call onClose; focus starts on `initialFocus` (else the first
 * control, the ×), stays inside while it is open and goes back to the
 * control that opened it, or to `returnFocus` when that control is gone (a
 * menu item: the menu closes as the dialog opens). Mounting plays the open UI sound and unmounting
 * the close one, in place of the click of the press that did it.
 */
export function DialogPanel({
  title,
  lead,
  closeLabel,
  onClose,
  className,
  initialFocus,
  returnFocus,
  children,
}: {
  title: string;
  /** A line beside the title, in the header. */
  lead?: ReactNode;
  /** The × button's aria-label. */
  closeLabel: string;
  onClose: () => void;
  /** Width, gap and frame colour for this dialog. */
  className?: string;
  /** The control focus starts on, such as the sign-in dialog's first provider. */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Where focus goes on close in place of the opener, such as a menu's trigger. */
  returnFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const container = usePortalContainer();
  // Radix only hands focus back to its own trigger; these dialogs are opened
  // by plain buttons (or the V key), so remember what had focus instead.
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    playSound("open");

    return () => playSound("close");
  }, []);

  return (
    <Radix.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <Radix.Portal container={container}>
        <Radix.Overlay className={u.overlay}>
          <Radix.Content
            className={`${u.panel} ${u.dialog} ${className ?? ""}`}
            aria-describedby={undefined}
            onOpenAutoFocus={(e) => {
              // Runs before focus moves in, so this is still the opener.
              opener.current =
                document.activeElement instanceof HTMLElement
                  ? document.activeElement
                  : null;

              if (initialFocus?.current) {
                e.preventDefault();
                initialFocus.current.focus();
              }
            }}
            onCloseAutoFocus={(e) => {
              e.preventDefault();
              (returnFocus?.current ?? opener.current)?.focus();
            }}
          >
            <div className={u.dialogHead}>
              <Radix.Title className={u.dialogTitle}>{title}</Radix.Title>
              {lead}
              <Radix.Close asChild>
                <Button
                  variant="icon"
                  className={u.dialogClose}
                  aria-label={closeLabel}
                >
                  ×
                </Button>
              </Radix.Close>
            </div>
            {children}
          </Radix.Content>
        </Radix.Overlay>
      </Radix.Portal>
    </Radix.Root>
  );
}
