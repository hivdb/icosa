import React from 'react';
import classNames from 'classnames';

import {usePopupTrigger} from './use-popup';
import type {PopupSide} from './place';
import style from './style.module.scss';

export {usePopup} from './use-popup';
export type {PopupOptions, PopupResult, PopupTriggerProps} from './use-popup';
export type {PopupSide} from './place';

/** Props of {@link HoverPopup} */
export interface HoverPopupProps {
  /** Remove the dotted line under the children. */
  noUnderline?: boolean;
  children: React.ReactNode;
  /** The contents of the popup. They can have links. */
  message?: React.ReactNode;
  /** How long the pointer must be over the children, in ms. */
  delay?: number;
  /** The preferred side of the children. Another one is used without room. */
  position?: PopupSide;
  /**
   * Names of CSS classes, to which `-trigger`, `-content` and `-arrow` are
   * added for the three parts.
   */
  className?: string;
}

/**
 * Show a message when the pointer is over the children, or when the keyboard is
 * on a link or a control in them. Without a message, only the children are
 * rendered.
 *
 * Use `usePopup` for many triggers, or for another look.
 */
export function HoverPopup({
  noUnderline = false,
  children,
  delay = 100,
  position = 'top',
  message,
  className
}: HoverPopupProps) {
  const names = className?.split(/\s+/).filter(Boolean) ?? [];
  const {getTriggerProps, renderPopup} = usePopupTrigger<null>({
    position,
    delay,
    interactive: true,
    arrow: true,
    theme: 'dark',
    className: classNames(names.map(name => `${name}-content`)),
    arrowClassName: classNames(names.map(name => `${name}-arrow`))
  });

  if (!message) {
    return children;
  }
  return <>
    <span
     data-no-underline={noUnderline ? '' : undefined}
     className={classNames(
       [...names, style['icosa-popup']].map(name => `${name}-trigger`)
     )}
     {...getTriggerProps(null)}>
      {children}
    </span>
    {renderPopup(() => message)}
  </>;
}
