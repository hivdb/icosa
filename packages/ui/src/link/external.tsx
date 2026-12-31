import React from 'react';
import classNames from 'classnames';

import style from './style.module.scss';

/** Props of {@link ExternalLink} */
export interface ExternalLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  noDefaultStyle?: boolean;
  className?: string;
  children?: React.ReactNode;
}

/** Link to another website, which opens in a new tab */
const ExternalLink: React.FC<ExternalLinkProps> = ({
  children,
  className,
  noDefaultStyle = false,
  ...props
}) => (
  <a
    target="_blank"
    rel="noopener noreferrer"
    {...props}
    className={classNames(noDefaultStyle ? null : style.link, className)}
  >
    {children}
  </a>
);

export default ExternalLink;

