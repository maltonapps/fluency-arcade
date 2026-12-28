import type { ComponentProps } from "react";
import { StyleSheet, Text, TextInput } from "react-native";

import { useWide } from "@/lib/WideScreen";
import { colors, fonts } from "@/theme/theme";

/** One labelled field of the sign-in form. */
export function EmailField({
  label,
  ...props
}: { label: string } & ComponentProps<typeof TextInput>) {
  const wide = useWide();

  return (
    <>
      <Text style={[styles.label, wide && styles.wideLabel]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoCorrect={false}
        style={styles.input}
        {...props}
        // eslint-disable-next-line @typescript-eslint/no-deprecated -- react-native-web has no `submitBehavior`: a desktop's Enter leaves the cursor in the field.
        {...(wide && { blurOnSubmit: false })}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: fonts.pixel,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.board,
  },
  input: {
    height: 48,
    paddingHorizontal: 12,
    marginBottom: 6,
    fontFamily: fonts.words,
    fontSize: 18,
    color: colors.ink,
    backgroundColor: colors.white,
    borderWidth: 4,
    borderColor: colors.ink,
  },
  wideLabel: { color: colors.ink },
});
