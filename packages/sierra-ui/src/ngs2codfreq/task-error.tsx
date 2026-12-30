import React from 'react';

import style from './style.module.scss';

/** Tell the user that the task failed, and why. */
export default function TaskError({children}: {children: React.ReactNode}) {
  return <p role="alert" className={style['task-error']}>
    <strong>Failed to process the FASTQ files.</strong> {children}
  </p>;
}
