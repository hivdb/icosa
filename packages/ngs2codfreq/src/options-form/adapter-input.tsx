import React from 'react';
import CheckboxInput from '@hivdb/ui/checkbox-input';

import style from './style.module.scss';


/** Props for {@link AdapterInput}. */
export interface AdapterInputProps<Name extends string> {
  name: Name;
  label: string;
  value: string;
  onChange: (name: Name, value: string) => void;
  disabled?: boolean;
  autoValue?: string;
  children?: React.ReactNode;
}

/** Input field for adapter sequences with auto-detect capability. */
export default function AdapterInput<Name extends string>({
  name,
  label,
  value,
  onChange,
  disabled,
  autoValue = 'auto',
  children
}: AdapterInputProps<Name>) {
  const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
    /** Handle text input changes for adapter sequence. */
    const handleChange = React.useCallback(
      (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newValue = event.currentTarget.value;
        onChange(name, newValue === '' ? autoValue : newValue);
      },
      [name, onChange, autoValue]
    );

    /** Toggle between auto-detect and manual adapter input. */
    const handleReset = React.useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => (
        event.currentTarget.checked ?
          onChange(name, autoValue) :
          textAreaRef.current?.focus()
      ),
      [name, onChange, autoValue]
    );

  return (
    <div className={style['fieldrow']}>
      <label
       className={style['fieldlabel']}
       htmlFor={name}>
        {label}:
      </label>
      <div className={style['fieldinput']}>
        <CheckboxInput
         disabled={disabled}
         id={`${name}-checkbox-input`}
         name={name}
         value="auto"
         onChange={handleReset}
         checked={value === autoValue}>
          Auto detect, or type/paste in:
        </CheckboxInput>
        <textarea
         ref={textAreaRef}
         className={style['sequence-textarea']}
         disabled={disabled}
         id={`${name}-textarea`}
         name={name}
         value={value === autoValue ? '' : value}
         onChange={handleChange} />
      </div>
      {children ?
        <div className={style['fielddesc']}>
          {children}
        </div> : null}
    </div>
  );
}
