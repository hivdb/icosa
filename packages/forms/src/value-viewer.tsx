import React from 'react';
import classNames from 'classnames';

import style from './style.module.scss';

/** Props of {@link ValueViewer} */
export interface ValueViewerProps extends React.ComponentPropsWithRef<'div'> {
  /** Whether the value can't be changed. */
  readOnly?: boolean;
  /** Called when the user wants to edit the value. */
  makeEditable?: () => void;
  /** Shown when there is no value. */
  emptyText?: React.ReactNode;
}

/**
 * Show the value of a field, with a link to edit it.
 *
 * @param props - {@link ValueViewerProps}
 * @returns The value.
 */
export default function ValueViewer({
  readOnly = false,
  makeEditable,
  emptyText = 'Unknown',
  className,
  children,
  ...props
}: ValueViewerProps) {
  const handleEdit = (evt: React.MouseEvent) => {
    evt.preventDefault();
    makeEditable?.();
  };

  return (
    <div
      {...props}
      onDoubleClick={readOnly ? undefined : handleEdit}
      className={classNames(
        style['value-viewer'], readOnly ? style['read-only'] : null, className
      )}
    >
      {children || <span className={style.trivia}>{emptyText}</span>}
      {readOnly ? null : <a href="#" onClick={handleEdit}>(edit)</a>}
    </div>
  );
}
