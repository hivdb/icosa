import React from 'react';
import lowerCase from 'lodash/lowerCase';
import upperFirst from 'lodash/upperFirst';

/** Props of {@link FieldLabel} */
export interface FieldLabelProps {
  /** Name of the field, which is the label unless there is another one. */
  name: string;
  /** Text of the label, without a colon. */
  label?: React.ReactNode;
  /** Id of the input. */
  htmlFor?: string;
  /** Additional CSS class names. */
  className?: string;
}

/**
 * Label in front of a field.
 *
 * @param props - {@link FieldLabelProps}
 * @returns The label with a colon.
 */
export default function FieldLabel({
  name, label, htmlFor, className
}: FieldLabelProps) {
  return (
    <label htmlFor={htmlFor} className={className}>
      {label || upperFirst(lowerCase(name))}:{' '}
    </label>
  );
}
