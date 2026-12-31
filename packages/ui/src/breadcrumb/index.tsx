import React from 'react';
import classNames from 'classnames';

import Link from '../link';

import style from './style.module.scss';

/** A page in the path that leads to the current one. */
export interface BreadcrumbPath {
  /** Address of the page. */
  to: string;
  /** Name of the page. */
  label: React.ReactNode;
  /** Whether this is the page that the user looks at. */
  isCurrent?: boolean;
}

/** Props of {@link Breadcrumb} */
export interface BreadcrumbProps {
  /** Pages from the home page to the current one. */
  paths: BreadcrumbPath[];
  /** Additional CSS class names. */
  className?: string;
}

/**
 * Show where a page belongs, with links to the pages above it.
 *
 * @param props - {@link BreadcrumbProps}
 * @returns The path as links.
 */
export default function Breadcrumb({paths, className}: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={classNames(style.breadcrumb, className)}
    >
      {paths.map(({to, label, isCurrent}, idx) => (
        <span key={idx} className={isCurrent ? style.current : undefined}>
          <Link
            to={to}
            noDefaultStyle
            aria-current={isCurrent ? 'page' : undefined}
          >
            {label}
          </Link>
        </span>
      ))}
    </nav>
  );
}
