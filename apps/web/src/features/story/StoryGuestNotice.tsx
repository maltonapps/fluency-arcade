"use client";

import { useTranslations } from "next-intl";

import { LockIcon } from "@fluency-arcade/web-ui/components/icons/LockIcon.tsx";
import { Button } from "@fluency-arcade/web-ui/components/ui/Button.tsx";

import { useMenuScreen } from "../../components/MenuScreen";

import s from "./story.module.css";

/** A guest's notice over the scene list (board St57BScenes): only the first scene is theirs, and SIGN IN. */
export function StoryGuestNotice({ scenes }: { scenes: number }) {
  const t = useTranslations();
  const { openSignIn } = useMenuScreen();

  return (
    <section className={s.notice}>
      <LockIcon className={s.glyph} />
      <p className={s.noticeText}>{t("story.guestNotice", { n: scenes })}</p>
      <Button variant="primary" size="menu" onClick={openSignIn}>
        {t("story.signIn")}
      </Button>
    </section>
  );
}
