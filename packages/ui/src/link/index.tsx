import React from 'react';
import classNames from 'classnames';
import {Link as FoundLink} from 'found';

import style from './style.module.scss';
import type {LinkProps} from './types';

export type {LinkProps};

/** `Link` of found acts on `target`, but does not write it on the element. */
const Anchor = ({
  anchorTarget,
  ...props
}: React.ComponentProps<'a'> & {anchorTarget?: string}) => (
  <a {...props} target={anchorTarget} />
);

/**
 * Link to a page of the website (`to`) or to any address (`href`). With
 * `linkStyle="help"`, it opens in a small window.
 */
const Link: React.FC<LinkProps> = ({
  to,
  children,
  linkStyle,
  className,
  noDefaultStyle = false,
  onClick,
  ...props
}) => {
  const openInNewWindow = React.useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      e && e.preventDefault();
      window.open(
        to as string,
        '_sierra-help-window',
        'width=960,height=700,resizable,scrollbars=yes,' +
          'menubar=no,toolbar=no,personalbar=no,status=no'
      );
      onClick?.(e);
    },
    [to, onClick]
  );

  if (linkStyle) {
    className = classNames(
      noDefaultStyle ? null : style[`${linkStyle}-link`],
      className
    );
  }
  className = classNames(noDefaultStyle ? null : style.link, className);
  const Component: React.ElementType = to ? FoundLink : 'a';
  const componentSpecificProps = to
    ? {
        to,
        ...(props.target ? {as: Anchor, anchorTarget: props.target} : {})
      }
    : {};
  return (
    <Component
      {...props}
      {...componentSpecificProps}
      className={className}
      onClick={linkStyle === 'help' ? openInNewWindow : onClick}
    >
      {children}
    </Component>
  );
};

export default Link;

