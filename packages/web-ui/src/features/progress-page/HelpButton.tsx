"use client";

import { useRef, useState } from "react";

import { Button } from "../../components/ui/Button.tsx";
import { Dialog } from "../../components/ui/Dialog.tsx";

import p from "./progress.module.css";

/** One line of the dialog: a figure's name and what it means. */
type Line = { term: string; text: string };

/**
 * The ? button and the dialog it opens: one line on what each figure, the
 * coverage and the chosen breakdown mean, the only place the page
 * explains itself (round 73, option B). CLOSE, × and Escape close it.
 */
export function HelpButton({
  label,
  title,
  close,
  closeLabel,
  lines,
}: {
  /** The ? button's accessible name. */
  label: string;
  title: string;
  close: string;
  closeLabel: string;
  lines: readonly Line[];
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button
        variant="icon"
        className={p.help}
        aria-label={label}
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true);
        }}
      >
        ?
      </Button>
      {open && (
        <Dialog
          title={title}
          closeLabel={closeLabel}
          onClose={() => {
            setOpen(false);
          }}
          className={p.helpDialog}
          initialFocus={closeRef}
        >
          <dl className={p.helpLines}>
            {lines.map(({ term, text }) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
          <Button
            ref={closeRef}
            variant="outlined"
            className={p.helpClose}
            onClick={() => {
              setOpen(false);
            }}
          >
            {close}
          </Button>
        </Dialog>
      )}
    </>
  );
}
