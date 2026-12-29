/** Runs `onPress` when `key` is pressed in a browser (`useKey.web.ts`); a phone's screens take no keys. */
export const useKey = (
  _key: string,
  _onPress: () => void,
  _enabled = true,
  _inner = false,
) => undefined;
