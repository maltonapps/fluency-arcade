import { useLocalSearchParams } from "expo-router";

import { OnSite } from "@/components/OnSite.web";

/** A word's stats, one of the website's Wordbook pages. */
export default function WordStatsRoute() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();

  return <OnSite path={`/wordbook/words/${encodeURIComponent(itemId)}`} />;
}
