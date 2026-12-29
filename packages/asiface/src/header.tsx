import React from 'react';
import Button from '@hivdb/ui/button';
import CheckboxInput from '@hivdb/ui/checkbox-input';
import {makeDownload} from '@hivdb/utils/download';

import ASILoader from './asi-loader';
import Logo from './logo';
import type {AlgorithmChange, Preload} from './types';
import style from './style.module.scss';


interface HeaderProps {
  /** Left out where the algorithm is not saved */
  autoSave?: boolean;
  asiXml?: string | null;
  asiFileName?: string | null;
  preloads: Preload[];
  onChange: (change: AlgorithmChange) => void;
}

export default function Header({
  autoSave = false,
  asiXml,
  asiFileName,
  preloads,
  onChange
}: HeaderProps) {

  const handleToggleAutoSave = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => onChange({
      autoSave: event.currentTarget.checked
    }),
    [onChange]
  );

  const handleSave = React.useCallback(
    () => {
      if (asiXml) {
        makeDownload(asiFileName || 'asi.xml', 'application/xml', asiXml);
      }
    },
    [asiXml, asiFileName]
  );

  return (
    <header className={style['asiface-header']}>
      <h1><Logo /></h1>
      <ASILoader preloads={preloads} onChange={onChange} />
      {asiXml ? <Button
       name="asi-save"
       onClick={handleSave}
       className={style['asi-save']}>
        Save XML
      </Button> : null}
      <CheckboxInput
       id="asi-auto-save"
       className={style['asi-auto-save-checkbox']}
       onChange={handleToggleAutoSave}
       checked={autoSave}>
        Auto save
      </CheckboxInput>
    </header>
  );
}
