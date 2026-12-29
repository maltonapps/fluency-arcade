import { LanguageStep } from "@/features/language/LanguageStep";
import { WideScreen } from "@/lib/WideScreen";

/** The language step opened from the hub, with BACK. */
export default function Language() {
  return (
    <WideScreen frame="menu">
      <LanguageStep withBack />
    </WideScreen>
  );
}
