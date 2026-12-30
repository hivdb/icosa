import React from 'react';

import explainError from './explain-error';
import style from './style.module.scss';

interface TaskErrorProps {
  /** The message of the runner, the server or the browser. */
  message: string;
  taskKey?: string;
}

/** Tell the user what went wrong, and what to do. */
export default function TaskError({message, taskKey}: TaskErrorProps) {
  const {title, advice, isOurs} = explainError(message);
  return <div role="alert" className={style['task-error']}>
    <p className={style['task-error-title']}>{title}</p>
    <p>What you can do:</p>
    <ul>
      {advice.map(text => <li key={text}>{text}</li>)}
    </ul>
    <details open={isOurs}>
      <summary>Details</summary>
      <p>{message}</p>
      {taskKey ? <p>Task: {taskKey}</p> : null}
    </details>
  </div>;
}
