import {
  type ComponentRef,
  type Ref,
  useImperativeHandle,
  useRef,
} from "react";
import { TextInput, type TextInputProps } from "react-native";

export type TypingField = ComponentRef<typeof TextInput>;

export type TypingInputProps = Omit<
  TextInputProps,
  | "ref"
  | "onChangeText"
  | "onSelectionChange"
  | "selection"
  | "submitBehavior"
  | "blurOnSubmit"
> & {
  ref?: Ref<TypingField>;
  /** What the box holds, and the syllable the keyboard is still building at its end ("" for none, and always on a phone, which doesn't say). */
  onChangeText: (text: string, composing: string) => void;
  /** The box is unseen, its text drawn elsewhere: a tap, a click or an arrow key never moves the caret from its end. */
  unseen?: boolean;
  /** A new prompt: a browser puts the cursor back in the box, which a click on GO took. A phone's stays. */
  freshKey?: string;
  /** A browser's alone: dimmed, and never takes the focus. */
  disabled?: boolean;
};

/**
 * The box every typing game types in: Enter sends the answer (`onSubmitEditing`)
 * and the keyboard stays up. A browser's is `TypingInput.web.tsx`.
 */
export function TypingInput({
  ref,
  value,
  onChangeText,
  unseen = false,
  freshKey: _freshKey,
  disabled: _disabled,
  ...props
}: TypingInputProps) {
  const field = useRef<TypingField>(null);
  const length = useRef(0);

  useImperativeHandle(ref, () => field.current as TypingField);

  const keepCaretAtEnd = ({ start, end }: { start: number; end: number }) => {
    if (start !== length.current || end !== length.current) {
      field.current?.setSelection(length.current, length.current);
    }
  };

  return (
    <TextInput
      ref={field}
      {...props}
      value={value}
      onChangeText={(text) => {
        length.current = text.length;
        onChangeText(text, "");
      }}
      submitBehavior="submit"
      // With a value the caret is part of the box's state; without one it is put back.
      {...(unseen &&
        (value === undefined
          ? {
              onSelectionChange: (e) => keepCaretAtEnd(e.nativeEvent.selection),
            }
          : { selection: { start: value.length, end: value.length } }))}
    />
  );
}
