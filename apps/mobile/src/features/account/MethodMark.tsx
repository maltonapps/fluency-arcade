import {
  EMAIL_MARK,
  PROVIDER_MARKS,
} from "@fluency-arcade/core/features/account/methodMarks";
import type { SignInMethod } from "@fluency-arcade/core/features/account/providers";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors } from "@/theme/theme";

/** The website's size for a mark, before the page's step. */
const SIZE = 20.8;

/** A sign-in method's mark before its name, on a desktop layout: the brand's own, or the pixel envelope. */
export function MethodMark({ method }: { method: SignInMethod }) {
  const { viewBox, paths } =
    method === "credential"
      ? {
          viewBox: EMAIL_MARK.viewBox,
          paths: [{ fill: colors.ink, d: EMAIL_MARK.d }],
        }
      : PROVIDER_MARKS[method];

  return (
    <View aria-hidden>
      <Svg viewBox={viewBox} width={SIZE} height={SIZE}>
        {paths.map((path) => (
          <Path key={path.fill} {...path} />
        ))}
      </Svg>
    </View>
  );
}
