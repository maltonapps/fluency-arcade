import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { PixelButton } from "@/components/ui/PixelButton";
import { colors, fonts } from "@/theme/theme";

import { BookArt } from "./BookArt";

/** The book, a title and a line in place of the list, with its one action under them. */
export function Message({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  /** GOLD for a page's one main action, else a quiet outline. */
  action?: { label: string; onPress: () => void; gold?: boolean };
}) {
  return (
    <View style={styles.message}>
      <BookArt px={6} color={colors.ink} />
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
      {action && (
        <PixelButton
          variant={action.gold ? "primary" : "quiet"}
          label={action.label}
          onPress={action.onPress}
          style={!action.gold && styles.plain}
          labelStyle={action.gold ? styles.goldLabel : styles.plainLabel}
        />
      )}
    </View>
  );
}

/** A kind with no items yet (PHRASES in a Wordbook of words), which lessons may never fill. */
export function Empty() {
  const t = useTranslations();

  return (
    <Message title={t("wordbook.emptyTitle")} text={t("wordbook.emptyBody")} />
  );
}

/** A Wordbook with nothing in it, over PROGRESS: LESSONS opens word lessons, where a word is shown before it is asked (#1342). */
export function EmptyBook() {
  const t = useTranslations();
  const router = useRouter();

  return (
    <Message
      title={t("wordbook.emptyTitle")}
      text={t("wordbook.emptyBodyLessons")}
      action={{
        label: t("lessons.title"),
        onPress: () => router.push("/study/lessons"),
        gold: true,
      }}
    />
  );
}

/** The Wordbook (or the Progress page, `text`) didn't load (offline, say): TRY AGAIN reads it again. */
export function LoadFailed({
  onRetry,
  text,
}: {
  onRetry: () => void;
  /** The line over TRY AGAIN; the Wordbook's when none. */
  text?: string;
}) {
  const t = useTranslations();

  return (
    <View accessibilityRole="alert" style={styles.message}>
      <Text style={styles.text}>{text ?? t("wordbook.loadFailed")}</Text>
      <PixelButton
        variant="quiet"
        label={t("wordbook.retry")}
        onPress={onRetry}
        style={styles.plain}
        labelStyle={styles.plainLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  message: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontFamily: fonts.pixelBold,
    fontSize: 26,
    letterSpacing: 2,
    color: colors.ink,
    textAlign: "center",
  },
  text: {
    fontFamily: fonts.words,
    fontSize: 16,
    lineHeight: 22,
    color: colors.softInk,
    textAlign: "center",
  },
  plain: { borderColor: colors.ink },
  goldLabel: { fontSize: 18 },
  plainLabel: { color: colors.ink },
});
