import React from 'react';
import classNames from 'classnames';
import {useRouter} from 'found';

import Link from '../link';

import style from './style.module.scss';

/** A line of the box. */
export interface InfoboxItem {
  /** Name of the value. */
  title?: React.ReactNode;
  /** Name when there is more than one value. */
  titlePlural?: React.ReactNode;
  /** One or several values. */
  value?: React.ReactNode | React.ReactNode[];
}

/** Props of {@link Infobox} */
export interface InfoboxProps {
  /** Lines of the box. */
  items?: InfoboxItem[];
  /**
   * What the box does when it is used, such as "select this patient". A text
   * becomes a link in the corner, anything else is shown there as it is.
   */
  hoverTip?: React.ReactNode;
  /** Page that the box opens. */
  linkTo?: string;
  /** Whether the box is used with a single click instead of a double click. */
  singleClick?: boolean;
  /** Called when the box is used, `preventDefault()` keeps the page. */
  onDoubleClick?: (evt: React.MouseEvent<HTMLElement>) => void;
  /** Additional CSS class names. */
  className?: string;
  /** Content above the lines. */
  children?: React.ReactNode;
}

/**
 * Show a record as a box of names and values, which can lead to a page.
 *
 * @param props - {@link InfoboxProps}
 * @returns The box.
 */
export default function Infobox({
  items = [],
  hoverTip,
  linkTo,
  singleClick = false,
  onDoubleClick,
  className,
  children
}: InfoboxProps) {
  const {router} = useRouter();
  const isTextTip = typeof hoverTip === 'string';

  const handleUse = (evt: React.MouseEvent<HTMLElement>) => {
    onDoubleClick?.(evt);
    if (linkTo && !evt.defaultPrevented) {
      router.push(linkTo);
    }
  };

  return (
    <div
      {...(singleClick ? {onClick: handleUse} : {onDoubleClick: handleUse})}
      title={singleClick || !isTextTip ?
        undefined : `Double click to ${hoverTip}`}
      className={classNames(
        style.infobox, singleClick ? style['single-click'] : null, className
      )}
    >
      {children}
      {hoverTip ? (
        <div className={style['hover-tip']}>
          {!isTextTip ? hoverTip : linkTo ? (
            <Link to={linkTo} noDefaultStyle title={`Click to ${hoverTip}`}>
              {hoverTip}
            </Link>
          ) : <a onClick={handleUse}>{hoverTip}</a>}
        </div>
      ) : null}
      {items.map(({title, titlePlural, value}, idx) => {
        const values = Array.isArray(value) ? value : [value];
        return (
          <div key={idx}>
            {title ? <>
              <strong>
                {titlePlural && values.length > 1 ? titlePlural : title}
              </strong>:{' '}
            </> : null}
            {values.map((one, valueIdx) => (
              <span
                key={valueIdx}
                className={classNames(
                  style.value,
                  // Commas can't separate values that have a comma
                  typeof one === 'string' && one.includes(',') ?
                    style['has-comma'] : null
                )}
              >
                {one}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
