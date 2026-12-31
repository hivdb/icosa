import React from 'react';

import FieldLabel from '../field-label';
import FormGroup from '../form-group';
import Messages from '../messages';
import useEditable from '../use-editable';
import ValueViewer from '../value-viewer';
import PartsInput from './parts-input';
import type {TextInputProps} from './types';

export type {TextInputProps} from './types';

/** Don't let the enter key submit the form */
function preventEnter(evt: React.KeyboardEvent) {
  if (evt.key === 'Enter') {
    evt.preventDefault();
  }
}

/**
 * Field for a short text. The text can consist of parts, such as the last and
 * the first name.
 *
 * @param props - {@link TextInputProps}
 * @returns The label, the input and its messages.
 */
export default function TextInput({
  name,
  label,
  value = '',
  onChange,
  placeholder = '',
  delimiter = ', ',
  messages = [],
  preventEnterSubmitting = true,
  editableByDefault,
  readOnly,
  type = 'text',
  onBlur,
  ...props
}: TextInputProps) {
  const id = React.useId();
  const {editable, autoFocus, makeEditable, handleBlur} = useEditable(
    {editableByDefault, readOnly}
  );

  let field;
  if (!editable) {
    field = (
      <ValueViewer readOnly={readOnly} makeEditable={makeEditable}>
        {value}
      </ValueViewer>
    );
  }
  else if (typeof placeholder === 'string') {
    field = (
      <input
        onKeyDown={preventEnterSubmitting ? preventEnter : undefined}
        autoFocus={autoFocus}
        {...props}
        {...{id, name, type, value, placeholder}}
        onChange={evt => onChange?.(evt.currentTarget.value)}
        onBlur={evt => {
          handleBlur();
          onBlur?.(evt);
        }}
      />
    );
  }
  else {
    field = (
      <PartsInput
        {...{name, value, delimiter, autoFocus, onChange}}
        placeholders={placeholder}
        onBlur={handleBlur}
      />
    );
  }

  return (
    <FormGroup>
      <FieldLabel htmlFor={id} name={name} label={label} />
      {field}
      <Messages messages={messages} />
    </FormGroup>
  );
}
