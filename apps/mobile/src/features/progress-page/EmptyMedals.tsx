import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { LockedPress } from "@/features/premium/LockedPress";
import { LockIcon } from "@/features/premium/LockIcon";
import { colors } from "@/theme/theme";

import { ChipSlot } from "./Chip";
import { medalStyle, RING } from "./Medal";
import { progressStyles as p } from "./progressStyles";
import { Ring } from "./Ring";

/** A figure while it loads: its ring a track, its figure and chip flat blocks. */
export function MedalSkeleton({
  name,
  dashed,
}: {
  name: ReactNode;
  dashed: boolean;
}) {
  return (
    <View style={medalStyle}>
      <Ring {...RING} shares={dashed ? [] : [null]} label={null}>
        <View style={[p.block, styles.figureBlock]} />
      </Ring>
      {name}
      <ChipSlot>
        <View style={[p.block, p.chipBlock]} />
      </ChipSlot>
    </View>
  );
}

/** SPEED or TOO SLOW for a free account: an empty ring with a lock in it, its chip's room kept. */
export function LockedMedal({ name }: { name: string }) {
  return (
    <LockedPress name={name} style={medalStyle}>
      <Ring {...RING} shares={[null]} label={null}>
        <LockIcon px={4.5} />
      </Ring>
      <Text style={[p.name, styles.lockedName]}>{name}</Text>
      <ChipSlot>{null}</ChipSlot>
    </LockedPress>
  );
}

const styles = StyleSheet.create({
  figureBlock: { width: 36, height: 18 },
  lockedName: { color: colors.muted },
});
