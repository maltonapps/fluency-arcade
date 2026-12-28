import { View, type ViewProps } from "react-native";

/** A layer whose `Zoomed fits` parts get smaller as it gets shorter (`web.css`), as the website's ready layer. */
export const FitsHeight = (props: ViewProps) => (
  <View {...props} {...{ dataSet: { fitsHeight: true } }} />
);
