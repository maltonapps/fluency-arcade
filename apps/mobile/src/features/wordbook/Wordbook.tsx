import { WORDBOOK } from "@fluency-arcade/core/config/game";
import {
  BOOK_KINDS,
  type BookKind,
  kindWith,
} from "@fluency-arcade/core/features/wordbook/bookKinds";
import { FIRST_SHOWN } from "@fluency-arcade/core/features/wordbook/shownGroups";
import type { Shown } from "@fluency-arcade/core/features/wordbook/wordbook";
import {
  NO_FILTERS,
  type WordbookFilters,
} from "@fluency-arcade/core/features/wordbook/wordbookFilter";
import { useNavigation } from "expo-router";
import { Suspense, useEffect, useEffectEvent, useState } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useTranslations } from "use-intl";

import { AreaHeader } from "@/components/AreaHeader";
import { Screen } from "@/components/Screen";
import { colors } from "@/theme/theme";

import { Book } from "./Book";
import { useGroupJump } from "./useGroupJump";
import { WordbookSkeleton } from "./WordbookSkeleton";
import { wordbookStyles } from "./wordbookStyles";

/** What the list shows: how many rows each label's group shows, which kind of item (WORDS or PHRASES), and the search and filters. */
export type WordbookPlace = {
  shown: Shown;
  kind: BookKind;
  filters: WordbookFilters;
};

/** Each visit starts at WORDS with each group's first rows and nothing filtered: the app doesn't remember filters. */
const START: WordbookPlace = {
  shown: FIRST_SHOWN,
  kind: BOOK_KINDS[0],
  filters: NO_FILTERS,
};

/**
 * The Wordbook (round 52, option A's app board): BACK and the title in the top bar,
 * then FOCUS TODAY, PROGRESS and the white panel with the search, FILTER and
 * the items of the chosen kind (WORDS or PHRASES) grouped by label, all in
 * one scroll. Until the pack's words and the account's Wordbook are here, a
 * skeleton in that layout. Changing the kind, the search or a filter shows
 * each group's first rows again; a topic lists WORDS, as only words carry
 * topics. A PROGRESS count scrolls to its group. The screen shrinks to stay
 * above the keyboard, and scrolls the panel to its top as the keyboard opens
 * and at each letter typed, since fewer results move the page: the search
 * box and the first results stay in view (#1397).
 */
export function Wordbook({ packId }: { packId: string }) {
  const t = useTranslations();
  const [place, setPlace] = useState(START);
  const { scroll, content, ...jump } = useGroupJump();
  const { text } = place.filters;
  const showSearch = useEffectEvent(jump.toList);
  const navigation = useNavigation();

  // After the new results are laid out.
  useEffect(() => {
    if (text !== "") {
      showSearch();
    }
  }, [text]);

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          onKeyboardDidShow={() => {
            // Any screen's keyboard calls this, a game's on top of this one too.
            if (navigation.isFocused()) {
              jump.toList();
            }
          }}
        >
          <View ref={content} style={wordbookStyles.page}>
            <AreaHeader
              title={t("wordbook.title")}
              strip={colors.player}
              inBar
              back="/study"
              sound={false}
            />
            <Suspense fallback={<WordbookSkeleton />}>
              <Book
                packId={packId}
                place={place}
                jump={jump}
                onFilters={(filters) =>
                  setPlace({
                    shown: FIRST_SHOWN,
                    kind: kindWith(place.kind, filters),
                    filters,
                  })
                }
                onKind={(kind) => {
                  if (kind !== place.kind) {
                    setPlace({ ...place, shown: FIRST_SHOWN, kind });
                  }
                }}
                onMore={(label) =>
                  setPlace({
                    ...place,
                    shown: {
                      ...place.shown,
                      [label]: place.shown[label] + WORDBOOK.groupMore,
                    },
                  })
                }
              />
            </Suspense>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
