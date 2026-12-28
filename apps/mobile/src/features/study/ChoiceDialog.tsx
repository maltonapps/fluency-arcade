import type { BoardChoice } from "@fluency-arcade/core/features/study/studyBoard";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { PixelDialog } from "@/components/ui/PixelDialog";
import { usePlaySound } from "@/features/sound/usePlaySound";
import { colors, fonts } from "@/theme/theme";

/**
 * A row's list of choices (#1415): one under the other, the chosen one gold
 * and those that can't be taken now greyed. Choosing one closes it.
 */
export function ChoiceDialog<T extends string>({
  title,
  value,
  choices,
  name,
  onPick,
  onClose,
}: {
  title: string;
  value: T;
  choices: readonly BoardChoice<T>[];
  name: (value: T) => string;
  onPick: (value: T) => void;
  onClose: () => void;
}) {
  const playSound = usePlaySound();

  return (
    <PixelDialog title={title} onClose={onClose}>
      <ScrollView>
        <View accessibilityRole="radiogroup" accessibilityLabel={title}>
          {choices.map((choice) => {
            const on = choice.value === value;

            return (
              <Pressable
                key={choice.value}
                accessibilityRole="radio"
                aria-checked={on}
                aria-disabled={!choice.open}
                disabled={!choice.open}
                onPress={() => {
                  playSound("toggle");
                  onPick(choice.value);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.choice,
                  pressed && styles.pressed,
                  on && styles.on,
                ]}
              >
                <Text style={[styles.name, !choice.open && styles.off]}>
                  {name(choice.value)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </PixelDialog>
  );
}

const styles = StyleSheet.create({
  choice: {
    justifyContent: "center",
    minHeight: 48,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 2,
    borderColor: colors.track,
  },
  pressed: { backgroundColor: colors.track },
  on: { backgroundColor: colors.accent },
  name: {
    fontFamily: fonts.pixelBold,
    fontSize: 16,
    letterSpacing: 1,
    color: colors.ink,
  },
  off: { opacity: 0.38 },
});
