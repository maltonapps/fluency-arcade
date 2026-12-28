import { StyleSheet } from "react-native";

import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";

import { type LaneKind, LANES, ROW_GAP } from "./lanes";

/** Each lane's top, from the first one's. */
const TOPS = LANES.map((_, i) =>
  LANES.slice(0, i).reduce((y, lane) => y + lane.height + ROW_GAP, 0),
);

/** A free account's SPEED and SLOW: a press laid over each lane's room, its lock where the lane's value goes. */
export function LockedLanes({ names }: { names: Record<LaneKind, string> }) {
  return LANES.map(
    ({ kind, height, premium }, i) =>
      premium && (
        <LockedPress
          key={kind}
          name={names[kind]}
          style={[styles.lane, { top: TOPS[i], height }]}
        >
          <LockIcon />
        </LockedPress>
      ),
  );
}

const styles = StyleSheet.create({
  lane: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "flex-end",
    justifyContent: "center",
  },
});
