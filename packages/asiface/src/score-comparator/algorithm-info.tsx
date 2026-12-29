import React from 'react';

import type {AlgorithmName} from '../vendor/asi-interpreter';
import style from '../style.module.scss';


interface AlgorithmInfoProps {
  oldInfo?: AlgorithmName;
  newInfo?: AlgorithmName;
}

export default function AlgorithmInfo({oldInfo, newInfo}: AlgorithmInfoProps) {

  return <div className={style['algorithm-info']}>
    {oldInfo && newInfo ? <>
      Modifies are compared between{' '}
      {oldInfo.ALGNAME} {oldInfo.ALGVERSION} ({oldInfo.ALGDATE})
      {' and '}
      {newInfo.ALGNAME} {newInfo.ALGVERSION} ({newInfo.ALGDATE}).
    </> : null}
  </div>;
}
