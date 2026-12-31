import React from 'react';

import Button, {type ButtonProps} from '@hivdb/ui/button';

import FormGroup from './form-group';
import style from './style.module.scss';

/** Props of a button, including `data-*` attributes */
type ExtraProps = Omit<ButtonProps, 'children'> & {
  [name: `data-${string}`]: string | number | boolean | undefined;
};

/** Props of {@link FormButtons} */
export interface FormButtonsProps {
  /** Called when the user submits the form. */
  onSubmit?: ButtonProps['onClick'];
  /** Called when the user wants the initial values back. */
  onReset?: ButtonProps['onClick'];
  /** Called when the user wants to see the result first. */
  onPreview?: ButtonProps['onClick'];
  submitText?: React.ReactNode;
  resetText?: React.ReactNode;
  previewText?: React.ReactNode;
  showSubmit?: boolean;
  showReset?: boolean;
  showPreview?: boolean;
  /** More props of the button, such as `disabled`. */
  submitProps?: ExtraProps;
  resetProps?: ExtraProps;
  previewProps?: ExtraProps;
  /** More buttons. */
  children?: React.ReactNode;
}

/**
 * Buttons at the end of a form.
 *
 * @param props - {@link FormButtonsProps}
 * @returns The buttons that are shown.
 */
export default function FormButtons({
  onSubmit,
  onReset,
  onPreview,
  submitText = 'Submit',
  resetText = 'Reset',
  previewText = 'Preview',
  showSubmit = true,
  showReset = true,
  showPreview = false,
  submitProps,
  resetProps,
  previewProps,
  children
}: FormButtonsProps) {
  return (
    <FormGroup className={style['form-buttons']}>
      {showSubmit ? (
        <Button
          type="submit" btnStyle="primary" onClick={onSubmit} {...submitProps}
        >
          {submitText}
        </Button>
      ) : null}
      {showPreview ? (
        <Button type="button" onClick={onPreview} {...previewProps}>
          {previewText}
        </Button>
      ) : null}
      {showReset ? (
        <Button type="reset" onClick={onReset} {...resetProps}>
          {resetText}
        </Button>
      ) : null}
      {children}
    </FormGroup>
  );
}
