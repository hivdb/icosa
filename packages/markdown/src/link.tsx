import React from 'react';
import {Link} from 'found';
import type {ExtraProps} from 'react-markdown';

/** Addresses that the router can't open, such as `mailto:` */
const OTHER_PROTOCOL = /^[a-z][a-z\d+.-]*:/i;

/** What react-markdown passes to a link */
interface MarkdownLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  /** Syntax tree node */
  node?: ExtraProps['node'];
}

/** The attributes of a link besides its address */
type LinkProps = Omit<MarkdownLinkProps, 'href' | 'node'>;

/**
 * Determine the target attribute for a link.
 *
 * @param href - Link destination.
 * @param props - Remaining anchor properties.
 * @returns Target string or `undefined` when not needed.
 */
function getTarget(href: string, props: LinkProps): string | undefined {
  const {target} = props;
  if (target) {
    return target;
  }
  if (/^(https?:\/\/|\/\/)/gi.test(href)) {
    return '_blank';
  }
  return undefined;
}

/**
 * Render either a router-aware link or a plain anchor element.
 */
function renderLink(href: string, props: LinkProps) {
  const {children, ...others} = props;
  const target = getTarget(href, props);
  if (
    !href.startsWith('#') && !OTHER_PROTOCOL.test(href) && target === undefined
  ) {
    return (
      <Link to={href} {...others as Omit<React.ComponentProps<typeof Link>, 'to'>}>
        {children}
      </Link>
    );
  }
  return (
    <a
     href={href}
     {...others}
     rel="noopener noreferrer"
     target={target}>
      {children}
    </a>
  );
}

/**
 * Interpret special link syntaxes and render the appropriate element.
 */
export default function MarkdownLink({
  href, node: _node, ...props
}: MarkdownLinkProps) {
  if (href === undefined) {
    // An anchor in the HTML of the content, which only has a name
    return <a {...props} />;
  }
  let type = 'link';
  if (href.startsWith('!')) {
    // The address itself can contain colons
    const [, linkType, address = ''] = /^!([^:]*):?(.*)$/s.exec(href)!;
    type = linkType;
    href = address.trim();
  }
  switch (type) {
    // case 'gist':
    //   return this.renderGist(href, props);
    case 'link':
    default:
      return renderLink(href, props);
  }
}
