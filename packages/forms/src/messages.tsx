import React from 'react';
import upperFirst from 'lodash/upperFirst';

import style from './style.module.scss';

/** How serious a message is. Errors prevent that the form is submitted. */
export type MessageLevel = 'error' | 'warning' | 'info';

/** Something the user should know about the value of a field */
export interface Message {
  /** What the user should know. */
  text: React.ReactNode;
  level: MessageLevel;
}

/** Props of {@link Messages} */
export interface MessagesProps {
  messages: Message[];
}

/**
 * Tell if there is a message of a level.
 *
 * @param messages - Messages of a validation.
 * @param level - Level to look for.
 * @returns Whether a message has this level.
 */
export function hasMessageLevel(
  messages: Message[], level: MessageLevel
): boolean {
  return messages.some(message => message.level === level);
}

/**
 * Decide after a validation if a form is submitted. The user has to confirm
 * that warnings are ignored.
 *
 * @param messages - Messages of all fields.
 * @param onSuccess - Submits the form.
 * @param onFailure - Called when there are errors. The page scrolls to its top,
 *   where the form says so.
 */
export function checkMessagesOnSubmit(
  messages: Message[], onSuccess: () => void, onFailure: () => void
): void {
  if (hasMessageLevel(messages, 'error')) {
    onFailure();
    window.scroll(0, 0);
  }
  else if (
    !hasMessageLevel(messages, 'warning') ||
    window.confirm(
      'There are unsolved warning messages. Please confirm to ignore them.'
    )
  ) {
    onSuccess();
  }
}

/**
 * List of messages, such as those below a field.
 *
 * @param props - {@link MessagesProps}
 * @returns The list, or nothing without messages.
 */
export default function Messages({messages}: MessagesProps) {
  if (messages.length === 0) {
    return null;
  }
  return (
    <ul className={style.messages}>
      {messages.map(({text, level}, idx) => (
        <li
          key={idx}
          className={level === 'info' ? undefined : style.warning}
        >
          {level === 'info' ? null : `${upperFirst(level)}: `}
          {text}
        </li>
      ))}
    </ul>
  );
}
