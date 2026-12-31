import type React from 'react';

import type {Message} from '../messages';
import type {EditableProps} from '../use-editable';

/** The props of the `input` that the field doesn't set itself */
type InputProps = Omit<
  React.ComponentPropsWithoutRef<'input'>,
  'value' | 'onChange' | 'placeholder' | 'name' | 'readOnly' | 'id'
>;

/** Props of {@link TextInput}. More props are passed to the `input`. */
export interface TextInputProps extends EditableProps, InputProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: React.ReactNode;
  value?: string;
  /** Called with the new value. */
  onChange?: (value: string) => void;
  /**
   * Example of a value. With a list, there is an input for each part of the
   * value.
   */
  placeholder?: string | string[];
  /**
   * What is between the parts of the value. The user gets from one part to the
   * next one with its first character.
   */
  delimiter?: string;
  /** Messages of the validation. */
  messages?: Message[];
  /** Whether the enter key doesn't submit the form. */
  preventEnterSubmitting?: boolean;
}
