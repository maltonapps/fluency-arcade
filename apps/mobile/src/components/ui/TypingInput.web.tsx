import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { TextInput } from "react-native";

import type { TypingField, TypingInputProps } from "./TypingInput";

/**
 * The box every typing game types in, in a browser, as the website's
 * `TextInput`: Enter keeps the cursor in the box and never sends while a
 * syllable is being built, and the game is told that syllable, so it isn't
 * judged yet. react-native-web passes no composition events on, so they are
 * read from the browser's own input, which its ref is.
 */
export function TypingInput({
  ref,
  onChangeText,
  unseen = false,
  freshKey,
  ...props
}: TypingInputProps) {
  const field = useRef<HTMLInputElement>(null);
  const composing = useRef("");

  useImperativeHandle(ref, () => field.current as unknown as TypingField);

  // The syllable is built: told again, now to be judged. Its last change came
  // before this event.
  const built = useEffectEvent((value: string) => onChangeText(value, ""));

  useEffect(() => {
    const input = field.current;

    if (!input) {
      return;
    }

    const update = (e: CompositionEvent) => {
      composing.current = e.data;
    };
    const end = () => {
      composing.current = "";
      built(input.value);
    };

    input.addEventListener("compositionupdate", update);
    input.addEventListener("compositionend", end);

    return () => {
      input.removeEventListener("compositionupdate", update);
      input.removeEventListener("compositionend", end);
    };
  }, []);

  useLayoutEffect(() => {
    if (freshKey !== undefined) {
      field.current?.focus();
    }
  }, [freshKey]);

  /** Moving the caret in the middle of a syllable would break it off. */
  const keepCaretAtEnd = ({ start, end }: { start: number; end: number }) => {
    const input = field.current;

    if (!input || composing.current) {
      return;
    }

    const { length } = input.value;

    if (start !== length || end !== length) {
      input.setSelectionRange(length, length);
    }
  };

  return (
    <TextInput
      ref={field as unknown as RefObject<TypingField | null>}
      {...props}
      onChangeText={(text) => onChangeText(text, composing.current)}
      onSelectionChange={
        unseen ? (e) => keepCaretAtEnd(e.nativeEvent.selection) : undefined
      }
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- react-native-web has no `submitBehavior`: this is its "submit".
      blurOnSubmit={false}
    />
  );
}
