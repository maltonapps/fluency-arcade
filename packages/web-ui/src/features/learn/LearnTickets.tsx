import { LangSpan } from "../../components/LangSpan.tsx";
import type { TicketSample } from "./learnGamePage.ts";
import type { LearnSite } from "./learnSite.ts";

import l from "./learn.module.css";
import g from "./learnGame.module.css";

/** Ticket office's page sample: prompts as travellers say them, each with the ticket's answer. */
export function LearnTickets({
  site,
  samples,
}: {
  site: LearnSite;
  samples: TicketSample[];
}) {
  const { t } = site;

  return (
    <section
      className={`${l.section} ${l.wordsSection}`}
      aria-labelledby="learn-tickets"
    >
      <h2 id="learn-tickets" className={l.heading}>
        {t("learn.ticketHeading")}
      </h2>
      <ul className={l.grammar}>
        {samples.map((s) => (
          <li key={s.id} className={l.grammarPoint}>
            <LangSpan t={s.prompt} className={l.grammarForm} />
            <span className={g.ticketAnswer}>{s.answer}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
