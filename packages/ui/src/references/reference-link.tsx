import React from 'react';
import { useRouter } from 'found';
import Children from 'react-children-utilities';

import { usePopupTrigger } from '../popup/use-popup';
import type { PopupTriggerProps } from '../popup';

import ReferenceContext from './reference-context';
import type { ReferenceObject } from './reference-context';
import useAutoUpdate from './use-auto-update';
import InlineRef from './inline-reference';
import buildRef, { BuildRefProps } from './build-ref';
import { focusElement } from './funcs';

import style from './style.module.scss';

/** Props of {@link RefLinkInternal} */
interface RefLinkInternalProps extends BuildRefProps {
  group?: string;
  name: string;
  refContext: ReferenceObject;
}

/**
 * Link to a reference inside of a `ReferenceContext`. It counts as a link as
 * long as it is rendered.
 */
function RefLinkInternal({
  group,
  name,
  refContext: {
    setReference,
    getReference,
    ensureLoaded,
    addLink,
    getLinkId,
    getNumber,
    getItemId
  },
  ...ref
}: RefLinkInternalProps) {
  const linkRef = React.useRef<HTMLAnchorElement>(null);
  const id = React.useId();
  // For the data, which can be loaded later
  useAutoUpdate();
  // The id changes when the links before this one are added or removed
  const linkId = getLinkId(name, id);

  // `ref` is a new object each time. Store the data only when it changes, so
  // that links with different data for a reference can't take turns forever
  const refKey = React.useMemo(() => {
    const entries = Object.entries(ref).filter(([key, value]) => (
      key !== 'children' && typeof value !== 'function'
    ));
    try {
      return JSON.stringify(Object.fromEntries(entries));
    }
    catch {
      // Elements can have circular references
      return entries.map(([key, value]) => `${key}:${String(value)}`).join('|');
    }
  }, [ref]);
  React.useEffect(() => {
    setReference(name, ref, /* incr= */ false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, refKey, setReference]);

  // After the reference is stored. The cleanup keeps the count right when the
  // link is removed, or added twice by StrictMode
  React.useEffect(() => addLink(name, id), [name, id, addLink]);

  const loaded = linkId !== undefined;
  const number = getNumber(name);
  const itemId = getItemId(name);

  const elemId = group ? `${group}__${linkId}` : linkId;
  const anchorTarget = group ? `ref__${group}__${itemId}` : `ref__${itemId}`;

  React.useEffect(() => {
    if (loaded) {
      setTimeout(() => {
        const elem = linkRef.current;
        if (!elem) {
          return;
        }
        let anchor = window.location.hash;
        if (anchor) {
          anchor = anchor.slice(1);
          if (anchor.length > 0 && anchor === elemId) {
            focusElement(elem);
          }
        }
      });
    }
  }, [loaded, elemId]);

  const handleClick = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt && evt.preventDefault();
    },
    []
  );

  const { match: { location }, router } = useRouter<never>();

  const handleAnchorClick = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt.preventDefault();
      const anchor = (evt.currentTarget.getAttribute('href') ?? '').slice(1);
      router.push({
        ...location,
        hash: `#${anchor}`
      });
      setTimeout(() => {
        const elem = document.getElementById(anchor);
        if (elem) {
          const parentLi = elem.closest('li');
          focusElement(parentLi);
        }
      });
    },
    [location, router]
  );

  const { getTriggerProps, renderPopup } = usePopupTrigger<null>({
    on: 'click',
    arrow: true,
    theme: 'none',
    className: `${style['ref-popup']}-content`,
    arrowClassName: `${style['ref-popup']}-arrow`
  });

  if (!loaded) {
    return null;
  }

  const renderTrigger = (props?: PopupTriggerProps) => (
    <sup {...props}>
      <a
        className={style['ref-link']}
        onClick={handleClick}
        ref={linkRef}
        id={elemId}
        href={`#${anchorTarget}`}
      >
        [{number}]
      </a>
    </sup>
  );

  return ensureLoaded(
    () => <>
      {renderTrigger(getTriggerProps(null))}
      {renderPopup(() => <>
        <a onClick={handleAnchorClick} href={`#${anchorTarget}`}>
          {number}
        </a>.{' '}
        {buildRef(getReference(name) ?? {})}
      </>)}
    </>,
    renderTrigger()
  );
}

/** Props of {@link RefLink} */
export interface RefLinkProps extends BuildRefProps {
  group?: string;
  name?: string;
  identifier?: string;
  authors?: string;
  year?: number | string;
  children?: React.ReactNode;
}

/**
 * Footnote link such as "[1]", which shows the reference in a popup.
 *
 * The name of the reference is `name`, `identifier`, the first author with the
 * year, or the text of the children. If the identifier ends with "#inline", the
 * reference itself is shown in place of the link.
 */
export default function RefLink({ group, name, identifier, ...props }: RefLinkProps) {
  const refContext = React.useContext(ReferenceContext);
  if (!refContext) {
    return null;
  }

  if (identifier && identifier.toLocaleLowerCase().endsWith('#inline')) {
    identifier = identifier.slice(0, identifier.length - 7);
    return <InlineRef group={group} name={identifier} />;
  }

  name = name || identifier;
  if (!name) {
    const { authors, year } = props;
    if (authors) {
      name = `${authors.split(' ', 2)[0]}${year}`;
    } else {
      name = Children.onlyText(props.children);
    }
  }

  for (const [key, val] of Object.entries(props)) {
    if (val === undefined) {
      delete props[key as keyof typeof props];
    }
  }

  return (
    <RefLinkInternal
      {...props}
      key={`${group ?? ''}${name}`}
      group={group}
      name={name}
      refContext={refContext}
    />
  );
}
