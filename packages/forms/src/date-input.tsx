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

export interface DateInputProps extends EditableProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: React.ReactNode;
  /** The day in local time. */
  value?: Date | null;
  /** Called with the new day, or with `null` when the input is empty. */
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

function getYearsAgo(years: number): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return date;
}

function formatDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}/${day}/${String(date.getFullYear()).padStart(4, '0')}`;
}

/**
 * Field for a day, which is typed or selected in a calendar.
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

  return (
    <FormGroup>
      <FieldLabel htmlFor={id} name={name} label={label} />
      {editable ? (
        <DatePicker
          {...{id, name, autoFocus, openToDate, excludeDates, highlightDates}}
          selected={value}
          onChange={(date: Date | null) => onChange?.(date)}
          onBlur={handleBlur}
          onClickOutside={handleBlur}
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
      <Messages messages={messages} />
    </FormGroup>
  );
}
