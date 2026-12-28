import {
  type RefObject,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { StyleSheet, TextInput } from "react-native";

import { useWide } from "@/lib/WideScreen";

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
  disabled = false,
  style,
  ...props
}: TypingInputProps) {
  const field = useRef<HTMLInputElement>(null);
  const composing = useRef("");
  const wide = useWide() !== null;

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

    // An unseen box still holds the words finished: undone and redone, they would count again.
    const keepWords = (e: InputEvent) => {
      if (unseen && e.inputType.startsWith("history")) {
        e.preventDefault();
      }
    };

    input.addEventListener("beforeinput", keepWords);
    input.addEventListener("compositionupdate", update);
    input.addEventListener("compositionend", end);

    return () => {
      input.removeEventListener("beforeinput", keepWords);
      input.removeEventListener("compositionupdate", update);
      input.removeEventListener("compositionend", end);
    };
  }, [unseen]);

  useLayoutEffect(() => {
    if (freshKey !== undefined) {
      field.current?.focus();
    }
  }, [freshKey]);

  /** Before each key's letter goes in, wherever a click or an arrow key left the caret. Moving it in the middle of a syllable would break the syllable off. */
  const keepCaretAtEnd = () => {
    const input = field.current;

    if (!input || composing.current) {
      return;
    }

    const { length } = input.value;

    if (input.selectionStart !== length || input.selectionEnd !== length) {
      input.setSelectionRange(length, length);
    }
  };

  return (
    <TextInput
      ref={field as unknown as RefObject<TypingField | null>}
      {...props}
      // The input's own `disabled`: react-native-web makes `editable={false}` read-only, which still takes the focus.
      {...{ disabled }}
      style={[style, disabled && styles.disabled]}
      // Read by `web.css`, which leaves the outline off a box nobody sees.
      {...(unseen && { dataSet: { unseen: true } })}
      // Read there too: a desktop's focus corners, drawn on the box's parent, which holds it alone.
      {...(wide && !unseen && { dataSet: { corners: true } })}
      onChangeText={(text) => onChangeText(text, composing.current)}
      onKeyPress={unseen ? keepCaretAtEnd : undefined}
      onSelectionChange={unseen ? keepCaretAtEnd : undefined}
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- react-native-web has no `submitBehavior`: this is its "submit".
      blurOnSubmit={false}
    />
  );
}

const styles = StyleSheet.create({ disabled: { opacity: 0.6 } });
