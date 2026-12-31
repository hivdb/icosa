import React from 'react';
import classNames from 'classnames';

import style from './style.module.scss';

/** Props of {@link FormGroup} */
export type FormGroupProps = React.ComponentPropsWithRef<'div'>;

/**
 * A line of a form: the label, the field and its messages.
 *
 * @param props - Props of the `div`.
 * @returns The line.
 */
export default function FormGroup({className, ...props}: FormGroupProps) {
  return (
    <div {...props} className={classNames(style['form-group'], className)} />
  );
}
