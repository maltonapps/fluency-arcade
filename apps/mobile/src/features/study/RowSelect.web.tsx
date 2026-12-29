import { StyleSheet, View } from "react-native";

import type { RowSelectProps } from "./RowSelect";
import { rowStyles } from "./rowStyles";

/** A desktop's row that opens a list, as the website's: the browser's own menu lies unseen over what the row shows (`web.css`), so its keys change it and a press anywhere opens it. A choice that can't be taken now is greyed in it. */
export function RowSelect<T extends string>({
  label,
  value,
  choices,
  name,
  onPick,
  children,
}: RowSelectProps<T>) {
  return (
    <View style={rowStyles.row} {...{ dataSet: { selectRow: true } }}>
      <View aria-hidden style={styles.face}>
        {children}
      </View>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => {
          const picked = choices.find((c) => c.value === e.target.value);

          if (picked) {
            onPick(picked.value);
          }
        }}
      >
        {choices.map((c) => (
          <option key={c.value} value={c.value} disabled={!c.open}>
            {name(c.value)}
          </option>
        ))}
      </select>
    </View>
  );
}

const styles = StyleSheet.create({
  face: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
});
