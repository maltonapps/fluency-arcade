import type { ReactNode } from "react";

import { LockIcon } from "../../components/icons/LockIcon.tsx";
import { LockedPart } from "../premium/LockedPart.tsx";
import type { ProgressSite } from "./progressSite.ts";
import { progressHref } from "./progressUrl.ts";
import { Ring } from "./Ring.tsx";

import l from "../premium/locked.module.css";
import c from "./charts.module.css";
import p from "./progress.module.css";

/** A figure while it loads: its ring a track, its figure and chip flat blocks. */
export function MedalSkeleton({
  name,
  dashed,
}: {
  name: ReactNode;
  dashed: boolean;
}) {
  return (
    <div className={p.medal}>
      <Ring
        size={112}
        thick={0.13}
        shares={dashed ? [] : [null]}
        label={null}
        className={p.figureRing}
      >
        <span className={`${p.block} ${p.figureBlock}`} />
      </Ring>
      <span className={p.name}>{name}</span>
      <span className={`${p.block} ${c.chipBlock}`} />
    </div>
  );
}

/** SPEED or TOO SLOW for a free account: an empty ring with a lock in it, its chip's room kept. */
export function LockedMedal({
  site,
  name,
}: {
  site: ProgressSite;
  name: string;
}) {
  return (
    <LockedPart
      site={site}
      name={name}
      from={progressHref("4w")}
      className={p.medal}
    >
      <Ring
        size={112}
        thick={0.13}
        shares={[null]}
        label={null}
        className={p.figureRing}
      >
        <LockIcon className={`${l.lock} ${p.ringLock}`} />
      </Ring>
      <span className={p.name}>{name}</span>
      <span className={`${c.chipBlock} ${p.held}`} />
    </LockedPart>
  );
}
