import React from 'react';

import Select, {type SelectHandle, type SelectOption} from '@hivdb/ui/select';

import FieldLabel from './field-label';
import FormGroup from './form-group';
import Messages, {type Message} from './messages';
import style from './style.module.scss';
import useEditable, {type EditableProps} from './use-editable';
import ValueViewer from './value-viewer';

/** An option, more data can be added to it. */
export interface SelectInputOption extends SelectOption {
  value: string;
}

/** Props of {@link SelectInput} */
export interface SelectInputProps<
  Option extends SelectInputOption = SelectInputOption
> extends EditableProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: string;
  options: Option[];
  /** The `value` of the selected option. */
  value?: string | null;
  /** Called with the option, or with `null` when the field was cleared. */
  onChange?: (option: Option | null) => void;
  placeholder?: string;
  /** What the menu says when no option contains the typed text. */
  noOptionsText?: string;
  /** Height in pixels of the options of a long list, 36 by default. */
  optionHeight?: number;
  /** Whether the user can remove the value. */
  isClearable?: boolean;
  /**
   * Find the options for the typed text. By default, those that contain it
   * anywhere. Both the label and the text come without accents.
   */
  filterOption?: (option: Option, input: string) => boolean;
  /** Whether the user can add an option, which `onCreate` has to do. */
  allowCreate?: boolean;
  /** Called with the text of the new option. */
  onCreate?: (option: {label: string}) => void;
  /** Whether the typed text can be a new option, by default any can. */
  isValidNewOption?: (input: string) => boolean;
  /**
   * Whether the typed text is this option already, in which case it is not
   * offered as a new one. By default, both have to be the same except for
   * upper and lower case.
   */
  isSameOption?: (option: Option, input: string) => boolean;
  /** Messages of the validation. */
  messages?: Message[];
}

/** Accents don't matter in a search. */
function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '');
}

/** Whether the typed text is the label of an option */
function hasSameLabel(option: SelectOption, input: string): boolean {
  return option.label.toLowerCase() === input.trim().toLowerCase();
}

/**
 * Field for one of many values. The user types to find them and may add another
 * one.
 *
 * @param props - {@link SelectInputProps}
 * @returns The label, the dropdown and its messages.
 */
export default function SelectInput<
  Option extends SelectInputOption = SelectInputOption
>({
  name,
  label,
  options,
  value,
  onChange,
  placeholder,
  noOptionsText = 'No options',
  optionHeight,
  isClearable = true,
  filterOption,
  allowCreate = false,
  onCreate,
  isValidNewOption,
  isSameOption = hasSameLabel,
  messages = [],
  editableByDefault,
  readOnly
}: SelectInputProps<Option>) {
  const id = React.useId();
  const {editable, autoFocus, makeEditable, handleBlur} = useEditable(
    {editableByDefault, readOnly}
  );
  const selected = options.find(option => option.value === value) ?? null;

  const customFilter = filterOption && (
    // react-select marks the option that creates another one with `__isNew__`
    ({data}: {data: Option & {__isNew__?: boolean}}, input: string) => (
      Boolean(data.__isNew__) || filterOption(
        {...data, label: stripAccents(data.label)}, stripAccents(input)
      )
    )
  );

  // While the user types, react-select stays at the option it was at. The first
  // one can be a new option by now, which the enter key has to select then.
  const selectRef = React.useRef<SelectHandle<Option>>(null);
  const [input, setInput] = React.useState('');
  React.useLayoutEffect(
    () => {
      if (input) {
        selectRef.current?.focusOption('first');
      }
    },
    [input]
  );

  return (
    <FormGroup>
      <FieldLabel htmlFor={id} name={name} label={label} />
      {editable ? (
        <div className={style['input-wrapper']}>
          <Select
            {...{
              name, label, options, placeholder, isClearable, allowCreate,
              onCreate, autoFocus, optionHeight
            }}
            noOptionsMessage={() => noOptionsText}
            {...(customFilter ? {filterOption: customFilter} : {})}
            ref={selectRef}
            inputId={id}
            onInputChange={setInput}
            escapeClearsValue
            value={selected}
            onChange={option => onChange?.(option)}
            onBlur={handleBlur}
            createOptionPosition="first"
            isValidNewOption={input => (
              input.trim() !== '' &&
              !options.some(option => isSameOption(option, input)) &&
              (isValidNewOption?.(input) ?? true)
            )}
            className={style.select}
            classNamePrefix="select"
          />
        </div>
      ) : (
        <ValueViewer readOnly={readOnly} makeEditable={makeEditable}>
          {selected?.label}
        </ValueViewer>
      )}
      <Messages messages={messages} />
    </FormGroup>
  );
}
