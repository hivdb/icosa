/**
 * Type definitions for the Select component.
 */
import type React from 'react';
import type {GroupBase, SelectInstance} from 'react-select';
import type {CreatableProps} from 'react-select/creatable';

/**
 * Represents a single option in a select dropdown. More data can be added to
 * it.
 */
export interface SelectOption {
  /** The value of the option */
  value?: string;
  /** The display label for the option */
  label: string;
  /** Clean label without prompt text (used for created options) */
  cleanLabel?: string;
  /** CSS class name for styling */
  className?: string;
  /** Whether the option is shown, but can't be selected */
  isDisabled?: boolean;
}

/**
 * Options shown below a title.
 *
 * @template Option Type of the options.
 */
export type SelectOptionGroup<Option extends SelectOption = SelectOption> =
  GroupBase<Option>;

/**
 * What `ref` gives access to.
 *
 * @template Option Type of the options.
 */
export type SelectHandle<Option extends SelectOption = SelectOption> =
  SelectInstance<Option, false, SelectOptionGroup<Option>>;

/** Props of react-select for a single value which may be a new one. */
type ReactSelectProps<Option extends SelectOption> = CreatableProps<
  Option, false, SelectOptionGroup<Option>
>;

/**
 * Props for the Select component. Those not listed here are passed to the
 * underlying react-select.
 *
 * @template Option Type of the options.
 */
export interface SelectProps<Option extends SelectOption = SelectOption>
  extends Omit<
    ReactSelectProps<Option>,
    'options' | 'value' | 'name' | 'onChange' | 'isMulti' |
    'isValidNewOption' | 'formatCreateLabel' | 'getNewOptionData' |
    'onCreateOption'
  > {
  /** Available options for the select, or groups of them */
  options?: readonly (Option | SelectOptionGroup<Option>)[];
  /** Allow users to create new options */
  allowCreate?: boolean;
  /** Function to load options asynchronously */
  loadOptions?: (
    input: string, callback: (options: Option[]) => void
  ) => void;
  /** Currently selected value */
  value?: Option | null;
  /** Name attribute for the select input */
  name: string;
  /** Label text for the select (used in prompt text) */
  label?: string;
  /** Callback when selection changes */
  onChange: (value: Option | null) => void;
  /** Callback when a new option is created */
  onCreate?: (value: {label: string}) => void;
  /**
   * Whether a new option may be created from the input. By default, from any
   * input that is not blank
   */
  isValidNewOption?: (inputValue: string) => boolean;
  /** Custom function to create prompt text for new options */
  promptTextCreator?: (
    label: string
  ) => {label: string; prompt: string} | string;
  /**
   * Height of an option in pixels, 36 by default. It is for menus with more
   * than 100 options, which only render those in sight.
   */
  optionHeight?: number;
  /** The underlying react-select, for example to move its focus */
  ref?: React.Ref<SelectHandle<Option>>;
}
