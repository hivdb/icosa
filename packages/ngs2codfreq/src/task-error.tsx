import explainError, {findAffected} from './explain-error';
import style from './style.module.scss';

/** Props for {@link TaskError}. */
interface TaskErrorProps {
  /** The message of the runner, the server or the browser. */
  message: string;
  taskKey?: string;
}

/** Tell the user what went wrong, and what to do. */
export default function TaskError({message, taskKey}: TaskErrorProps) {
  const {title, advice, isOurs} = explainError(message);
  const affected = findAffected(message);
  return <div role="alert" className={style['task-error']}>
    <p className={style['task-error-title']}>{title}</p>
    {affected.length > 0 ? <p>Affected: {affected.join(', ')}</p> : null}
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
