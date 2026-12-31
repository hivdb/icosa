import React from 'react';
import classNames from 'classnames';

import style from './style.module.scss';

/** Props of {@link BasicLink} */
export interface BasicLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  children?: React.ReactNode;
}

/** An `a` element in the style of the website */
const BasicLink: React.FC<BasicLinkProps> = ({
  children, className, ...props
}) => (
  <a {...props} className={classNames(style.link, className)}>
    {children}
  </a>
);

export default BasicLink;

