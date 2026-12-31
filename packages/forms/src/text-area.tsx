import React from 'react';
import AutosizeTextarea, {
  type TextareaAutosizeProps
} from 'react-textarea-autosize';

import FieldLabel from './field-label';
import FormGroup from './form-group';
import Messages, {type Message} from './messages';
import style from './style.module.scss';
import useEditable, {type EditableProps} from './use-editable';
import ValueViewer from './value-viewer';

/** The props of the `textarea` that the field doesn't set itself */
type NativeProps = Omit<
  TextareaAutosizeProps,
  'value' | 'onChange' | 'name' | 'readOnly' | 'id' | 'ref'
>;

/** Props of {@link TextArea}. More props are passed to the `textarea`. */
export interface TextAreaProps extends EditableProps, NativeProps {
  /** Name of the field. */
  name: string;
  /** Text of the label, by default the name. */
  label?: React.ReactNode;
  value?: string;
  /** Called with the new value. */
  onChange?: (value: string) => void;
  /** Messages of the validation. */
  messages?: Message[];
}

/**
 * Field for a text of several lines. It is as high as its content.
 *
 * @param props - {@link TextAreaProps}
 * @returns The label and the input below it.
 */
export default function TextArea({
  name,
  label,
  value = '',
  onChange,
  messages = [],
  editableByDefault,
  readOnly,
  onBlur,
  ...props
}: TextAreaProps) {
  const id = React.useId();
  const {editable, autoFocus, makeEditable, handleBlur} = useEditable(
    {editableByDefault, readOnly}
  );

  return (
    <FormGroup>
      <FieldLabel
        htmlFor={id} name={name} label={label} className={style['full-width']}
      />
      <div className={style['full-width']}>
        {editable ? (
          <AutosizeTextarea
            autoFocus={autoFocus}
            {...props}
            {...{id, name, value}}
            onChange={evt => onChange?.(evt.currentTarget.value)}
            onBlur={evt => {
              handleBlur();
              onBlur?.(evt);
            }}
          />
        ) : (
          <ValueViewer
            readOnly={readOnly} emptyText="(empty)" makeEditable={makeEditable}
          >
            {value}
          </ValueViewer>
        )}
      </div>
      <Messages messages={messages} />
    </FormGroup>
  );
}
