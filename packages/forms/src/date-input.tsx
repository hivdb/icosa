import React from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

import FieldLabel from './field-label';
import FormGroup from './form-group';
import Messages, {type Message} from './messages';
import style from './style.module.scss';
import useEditable, {type EditableProps} from './use-editable';
import ValueViewer from './value-viewer';

// The first one is shown, the user may type any of them
const DATE_FORMATS = [
  'MM/dd/yyyy', 'M/d/yyyy', 'MM-dd-yyyy', 'MMddyyyy', 'M-d-yyyy',
  'yyyy-MM-dd', 'yyyy-M-d', 'yyyy/MM/dd', 'yyyy/M/d'
];

const INVALID_MESSAGE: Message = {
  text: 'This date is not valid or out of range.', level: 'error'
};

/** Props of {@link DateInput} */
export interface DateInputProps extends EditableProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: React.ReactNode;
  /** The day in local time. */
  value?: Date | null;
  /**
   * Called with the new day, or with `null` when the input is empty or was left
   * with something else than a day that can be selected.
   */
  onChange?: (value: Date | null) => void;
  /** First day that can be selected, by default 120 years ago. */
  minDate?: Date;
  /** Last day that can be selected, by default today. */
  maxDate?: Date;
  /** Month that the calendar shows as long as there is no value. */
  openToDate?: Date;
  /** Days that can't be selected. */
  excludeDates?: Date[];
  /** Days that stand out in the calendar. */
  highlightDates?: Date[];
  /** Messages of the validation. */
  messages?: Message[];
}

/** The day of today, `years` ago */
function getYearsAgo(years: number): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date;
}

/** Write a day as MM/DD/YYYY */
function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}/${day}/${String(date.getFullYear()).padStart(4, '0')}`;
}

/**
 * The input of the date picker. It corrects two habits of `react-datepicker`:
 *
 * - The picker takes the focus away from the input once a day was selected or
 *   the calendar was closed with the keyboard. Users go on typing there.
 * - The picker focuses a day when it renders while nothing has the focus. That
 *   is so for a moment while the focus moves from the input to another field,
 *   which would then not get it.
 */
function PickerInput({
  ref, onBlur, ...props
}: React.ComponentPropsWithRef<'input'>) {
  const setRef = React.useCallback(
    (elem: HTMLInputElement | null) => {
      if (elem) {
        elem.blur = () => undefined;
      }
      if (typeof ref === 'function') {
        ref(elem);
      }
      else if (ref) {
        ref.current = elem;
      }
    },
    [ref]
  );
  return (
    <input
      {...props}
      ref={setRef}
      onBlur={evt => {
        setTimeout(() => onBlur?.(evt));
      }}
    />
  );
}

/**
 * Field for a day, which is typed or selected in a calendar. What is not a day
 * stays in the input, so that the user can correct it.
 *
 * @param props - {@link DateInputProps}
 * @returns The label, the input and its messages.
 */
export default function DateInput({
  name,
  label,
  value = null,
  onChange,
  minDate,
  maxDate,
  openToDate,
  excludeDates,
  highlightDates,
  messages = [],
  editableByDefault,
  readOnly
}: DateInputProps) {
  const id = React.useId();
  const {editable, autoFocus, makeEditable, handleBlur} = useEditable(
    {editableByDefault, readOnly}
  );
  // What the user typed until it is a day and the input was left
  const [text, setText] = React.useState<string | null>(null);
  const [isInvalid, setInvalid] = React.useState(false);
  const isAcceptedRef = React.useRef(true);
  const fieldRef = React.useRef<HTMLDivElement>(null);

  const accept = () => {
    isAcceptedRef.current = true;
    setText(null);
    setInvalid(false);
  };

  // Another value replaces the text, such as the initial one
  const time = value?.getTime();
  React.useEffect(
    () => {
      if (isInvalid && time !== undefined) {
        accept();
      }
    },
    [isInvalid, time]
  );

  // A reset doesn't change the value when there was none
  React.useEffect(
    () => {
      const form = fieldRef.current?.closest('form');
      form?.addEventListener('reset', accept);
      return () => form?.removeEventListener('reset', accept);
    },
    []
  );

  const handleChangeRaw = (
    evt?: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement> |
      React.ChangeEvent<HTMLElement>
  ) => {
    if (evt?.type === 'change' && evt.target instanceof HTMLInputElement) {
      setText(evt.target.value);
      setInvalid(false);
      // Until `onChange` is called, which happens next
      isAcceptedRef.current = false;
    }
    else {
      accept();
    }
  };

  const handleLeave = () => {
    if (isAcceptedRef.current) {
      setText(null);
      handleBlur();
    }
    else {
      setInvalid(true);
      // The previous day must not be submitted in place of the text
      if (value) {
        onChange?.(null);
      }
    }
  };

  return (
    <FormGroup ref={fieldRef}>
      <FieldLabel htmlFor={id} name={name} label={label} />
      {editable || isInvalid ? (
        <DatePicker
          {...{id, name, autoFocus, excludeDates, highlightDates}}
          customInput={<PickerInput type="text" />}
          // The picker prefers this month to the one of the value
          openToDate={value ? undefined : openToDate}
          selected={value}
          value={text ?? undefined}
          onChangeRaw={handleChangeRaw}
          onChange={(date: Date | null) => {
            isAcceptedRef.current = true;
            onChange?.(date);
          }}
          allowSameDay
          onBlur={handleLeave}
          onClickOutside={handleLeave}
          minDate={minDate ?? getYearsAgo(120)}
          maxDate={maxDate ?? new Date()}
          dateFormat={DATE_FORMATS}
          strictParsing
          placeholderText="MM/DD/YYYY"
          autoComplete="off"
          peekNextMonth
          showMonthDropdown
          showYearDropdown
          dropdownMode="select"
          popperClassName={style['date-popper']}
        />
      ) : (
        <ValueViewer readOnly={readOnly} makeEditable={makeEditable}>
          {value ? formatDate(value) : null}
        </ValueViewer>
      )}
      <Messages messages={isInvalid ? [INVALID_MESSAGE] : messages} />
    </FormGroup>
  );
}
