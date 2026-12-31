import React from 'react';
import classNames from 'classnames';

import Messages from './messages';
import style from './style.module.scss';

/** Props of {@link Form} */
export interface FormProps extends React.ComponentPropsWithRef<'form'> {
  /** Whether the fields are next to each other instead of below. */
  inline?: boolean;
  /** Whether to tell the user above the fields that there are errors. */
  invalid?: boolean;
}

/**
 * Form that lines up the labels and the fields.
 *
 * @param props - {@link FormProps}
 * @returns The form.
 */
export default function Form({
  inline = false,
  invalid = false,
  className,
  children,
  ...props
}: FormProps) {
  return (
    <form
      {...props}
      className={classNames(
        inline ? style['form-inline'] : style['form-horizontal'], className
      )}
    >
      {invalid ? (
        <Messages
          messages={[{level: 'error', text: 'Please fix following errors.'}]}
        />
      ) : null}
      {children}
    </form>
  );
}
