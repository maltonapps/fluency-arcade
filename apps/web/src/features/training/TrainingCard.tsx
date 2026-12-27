"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { DumbbellIcon } from "../../components/icons/DumbbellIcon";
import { useMenuScreen } from "../../components/MenuScreen";
import { HubCard, HubCardFace } from "../hub/HubCard";
import { TrainingLock } from "./TrainingLock";

import n from "../../components/nav.module.css";

/** What the hub knows of the training in the chosen pack: a guest has none, and today's may be done. */
export type TrainingCardState = "guest" | "ready" | "done";

const LOOK = `${n.cardDaily} ${n.cardTraining}`;

/** TRAINING in the hub's fallback, a still card. */
export function TrainingCardFrame() {
  const t = useTranslations();

  return (
    <div className={`${n.card} ${LOOK} ${n.cardIdle}`} aria-hidden="true">
      <HubCardFace
        icon={<DumbbellIcon className={n.cardIcon} />}
        name={t("training.title")}
      />
    </div>
  );
}

/**
 * The hub's TRAINING card (#1436, round 80), beside DAILY and muted like it
 * once today's is done. A guest's has the padlock and asks to sign in; an
 * account's opens the training, `mark` its chevron or its padlock (only
 * this card shows it).
 */
export function TrainingCard({
  state,
  mark,
}: {
  state: TrainingCardState;
  mark: ReactNode;
}) {
  const t = useTranslations();
  const { openSignIn } = useMenuScreen();
  const face = {
    icon: <DumbbellIcon className={n.cardIcon} />,
    name: t("training.title"),
  };

  switch (state) {
    case "guest":
      return (
        <button
          type="button"
          className={`${n.card} ${LOOK}`}
          onClick={openSignIn}
        >
          <HubCardFace {...face} mark={<TrainingLock />} />
        </button>
      );
    case "done":
      return (
        <div className={`${n.card} ${LOOK} ${n.cardIdle} ${n.cardDone}`}>
          <HubCardFace {...face} />
        </div>
      );
    case "ready":
      return (
        <HubCard href="/training" className={LOOK} {...face} mark={mark} />
      );
  }
}
