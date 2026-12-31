import React from 'react';

import FieldLabel from './field-label';
import FormGroup from './form-group';
import ValueViewer from './value-viewer';

/** Props of {@link ReadOnlyInput} */
export interface ReadOnlyInputProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: React.ReactNode;
  /** Shown when there is no value. */
  placeholder?: React.ReactNode;
  /** The value. */
  value?: string;
  /** More complex content instead of the value. */
  children?: React.ReactNode;
}

/**
 * Value that looks like the other fields, but can't be edited.
 *
 * @param props - {@link ReadOnlyInputProps}
 * @returns The label and the value.
 */
export default function ReadOnlyInput({
  name,
  label,
  placeholder = 'Not available',
  value,
  children
}: ReadOnlyInputProps) {
  return (
    <FormGroup>
      <FieldLabel name={name} label={label} />
      <ValueViewer readOnly emptyText={placeholder}>
        {children || value}
      </ValueViewer>
    </FormGroup>
  );
}
