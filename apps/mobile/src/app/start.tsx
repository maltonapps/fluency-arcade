import { LanguageStep } from "@/features/language/LanguageStep";
import { WideScreen } from "@/lib/WideScreen";

/** The language step a signed-out player chooses on, before sign-in (#1341). */
export default function Start() {
  return (
    <WideScreen frame="menu">
      <LanguageStep />
    </WideScreen>
  );
}
