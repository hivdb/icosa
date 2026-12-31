import React from 'react';
import Link from '../link';

import style from './style.module.scss';

declare global {
  interface Window {
    /** Set by the website when it renders pages without a browser */
    __SERVER_RENDERING?: boolean;
  }
}

let _isPositionStickySupported: boolean | undefined;

/** Whether the browser supports `position: sticky` */
function isPositionStickySupported() {
  if (window.__SERVER_RENDERING) {
    return true;
  }
  if (typeof _isPositionStickySupported === 'undefined') {
    const elem = document.createElement('div');
    _isPositionStickySupported = true;
    elem.style.position = 'sticky';
    if (elem.style.position === 'sticky') {
      return true;
    }
    elem.style.position = '-webkit-sticky';
    if (elem.style.position === '-webkit-sticky') {
      return true;
    }
    _isPositionStickySupported = false;
  }
  return _isPositionStickySupported;
}

  interface ItemLinkProps {
    href?: string;
    to?: string;
    className?: string;
    onClick?: () => void;
    children: React.ReactNode;
  }

  /**
   * Render a sidebar link with consistent styling and title attribute.
   */
  function ItemLink({
  href,
  to,
  className,
  onClick,
  children
  }: ItemLinkProps) {
    return (
    <Link
      noDefaultStyle
      className={className}
      to={to}
      href={href}
      onClick={onClick}>
      <span title={typeof children === 'string' ? children : undefined}>
        {children}
      </span>
    </Link>
  );
}

  interface SidebarItemProps {
    /** Display label shown inside the sidebar. */
    children: React.ReactNode;
    /** Unique item name used for selection. */
    name?: string;
    /** Target href for anchor navigation. */
    href?: string;
    /** Target location for router navigation. */
    to?: string;
    /** Click handler. */
    onClick?: () => void;
  }

  /**
   * Placeholder component representing a sidebar link item.
   *
   * The component itself renders nothing but allows React to carry props
   * describing each sidebar entry.
   */
  export function SidebarItem({children}: SidebarItemProps): React.JSX.Element | null {
    return <>{children}</>;
  }

/** Props of {@link Sidebar} */
interface SidebarProps {
  title: React.ReactNode;
  currentSelected?: string;
  children:
    | React.ReactElement<SidebarItemProps>
    | React.ReactElement<SidebarItemProps>[];
}

/**
 * List of links next to the content, which stays in the view. Its children are
 * {@link SidebarItem} elements.
 */
export default function Sidebar({
  title,
  currentSelected,
  children
}: SidebarProps) {
  const items = Array.isArray(children) ? children : [children];
  return <div className={
    isPositionStickySupported() ?
      style['sidebar-sticky-container'] :
      style['sidebar-fixed-container']
  }>
    <div className={style['sidebar-container']}>
      <nav className={style['sidebar-general']}>
        <div className={style['sidebar-title']}>{title}</div>
        <ul>
          {items.map((item, idx) => (
            <li key={idx}>
              <ItemLink
                className={item.props.name === currentSelected ? style.current : undefined}
                to={item.props.to}
                href={item.props.href}
                onClick={item.props.onClick}
              >
                {item.props.children}
              </ItemLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  </div>;
}
