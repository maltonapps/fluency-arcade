import { View, type ViewProps } from "react-native";

/** On a desktop layout, a layer whose `Zoomed fits` parts get smaller as it gets shorter (`FitsHeight.web.tsx`); on a phone a plain view. */
export const FitsHeight = (props: ViewProps) => <View {...props} />;
