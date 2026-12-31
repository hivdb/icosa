import React from 'react';
import RadioInput from '@hivdb/ui/radio-input';

import style from './style.module.scss';

/**
 * Props for {@link DisableFlagSwitch}. `textChoices` are the labels of
 * `valueChoices`.
 */
export interface DisableFlagSwitchProps<T, Name extends string> {
  name: Name;
  label: string;
  value: T | undefined;
  onChange: (name: Name, value: T) => void;
  valueChoices: readonly T[];
  textChoices: readonly string[];
  children?: React.ReactNode;
}

/** Generic radio switch for toggling between values. */
export default function DisableFlagSwitch<T, Name extends string>({
  name,
  label,
  value,
  onChange,
  valueChoices,
  textChoices,
  children
}: DisableFlagSwitchProps<T, Name>) {
    /** Handle radio selection changes. */
    const handleChange = React.useCallback(
      (event: React.ChangeEvent<HTMLInputElement>) => onChange(
        name,
        valueChoices[Number.parseInt(event.currentTarget.value)]
      ),
      [name, valueChoices, onChange]
    );

  return (
    <div className={style['fieldrow']}>
      <label
       className={style['fieldlabel']}
       htmlFor={name}>
        {label}:
      </label>
      <div className={style['fieldinput']}>
        {valueChoices.map(
          (val, idx) => (
            <RadioInput
             id={`${name}-${idx}`}
             key={`${name}-${idx}`}
             className={style['switch-radio']}
             name={name}
             value={idx}
             onChange={handleChange}
             checked={value === val}>
              {textChoices[idx]}
            </RadioInput>
          )
        )}
      </div>
      {children ?
        <div className={style['fielddesc']}>
          {children}
        </div> : null}
    </div>
  );
}
