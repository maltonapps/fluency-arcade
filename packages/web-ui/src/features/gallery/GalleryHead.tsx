import g from "./gallery.module.css";

/** The gallery's one line over its frames: the pack's language and how many pictures are finished; each a flat block while it isn't known (null). */
export function GalleryHead({
  language,
  done,
}: {
  language: string | null;
  done: string | null;
}) {
  return (
    <p className={g.head}>
      {language === null ? (
        <span className={`${g.lang} ${g.block} ${g.langBlock}`}>&nbsp;</span>
      ) : (
        <span className={g.lang}>{language.toUpperCase()}</span>
      )}
      {done === null ? (
        <span className={`${g.done} ${g.block} ${g.doneBlock}`}>&nbsp;</span>
      ) : (
        <span className={g.done}>{done}</span>
      )}
    </p>
  );
}
