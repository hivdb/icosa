import React from 'react';
import { useRouter } from 'found';

import ReferenceContext, { useReference } from './reference-context';
import type { NumberedReference } from './reference-context';
import RefDefinition from './reference-definition';
import buildRef from './build-ref';
import style from './style.module.scss';
import LoadExternalRefData from './load-references';
import InlineRef from './inline-reference';
import { focusElement } from './funcs';
import useAutoUpdate from './use-auto-update';

import Loader from '../loader';

export {
  ReferenceContext,
  useAutoUpdate,
  useReference,
  InlineRef,
  RefDefinition,
  LoadExternalRefData
};

export type {
  NumberedReference,
  ReferenceData,
  ReferenceNumber,
  RefDataLoader,
  RefDataLoaderProps,
  SetReference
} from './reference-context';

export { default as RefLink } from './reference-link';

/** Props of {@link RefItem} */
type RefItemProps = Omit<NumberedReference, 'name'>;

/**
 * Renders an individual reference list item including back links to the
 * citation locations.
 */
function RefItem({ number, itemId, linkIds, ...rest }: RefItemProps) {
  const itemRef = React.useRef<HTMLLIElement>(null);

  React.useEffect(() => {
    setTimeout(() => {
      const elem = itemRef.current;
      if (!elem) {
        return;
      }
      let anchor = window.location.hash;
      if (anchor) {
        anchor = anchor.slice(1);
        if (anchor.length > 0 && anchor === elem.id) {
          focusElement(elem);
        }
      }
    });
  });

  const { match: { location }, router } = useRouter<never>();

  const handleClick = React.useCallback(
    (evt: React.MouseEvent<HTMLAnchorElement>) => {
      evt.preventDefault();
      // Not the property "href", which is the full address
      const href = evt.currentTarget.getAttribute('href') ?? '';
      const anchor = href.slice(1);
      router.push({
        ...location,
        hash: `#${anchor}`
      });
      setTimeout(() => {
        const elem = document.getElementById(anchor);
        focusElement(elem!);
      });
    },
    [location, router]
  );

  const children = buildRef(rest);
  const multiLinks = linkIds.length > 1;
  if (linkIds.length === 0) {
    return null;
  }
  return (
    <li id={`ref__${itemId}`} ref={itemRef}>
      {multiLinks ? (
        <>
          <span>^</span>{' '}
        </>
      ) : null}
      {linkIds.map((linkId, idx) => [
        <a
          key={idx}
          className={style['cite-back-link']}
          onClick={handleClick}
          href={`#${linkId}`}
        >
          {multiLinks ? <sup>{number}.{idx + 1}</sup> : '^'}
        </a>,
        ' '
      ])}
      {children}
    </li>
  );
}

/** Props of {@link References} */
interface ReferencesProps {
  placeholder?: React.ReactNode;
}

/**
 * Displays all registered references in an ordered list.
 */
export default function References({
  placeholder = <Loader inline />
}: ReferencesProps) {
  const { ensureLoaded } = React.useContext(ReferenceContext) ?? {};
  useAutoUpdate();

  return (
    <ol className={style.references}>
      {ensureLoaded ? ensureLoaded(
        ({ getLinkedReferences }) =>
          getLinkedReferences().map(refProps => (
            <RefItem {...refProps} key={refProps.itemId} />
          )),
        placeholder
      ) : null}
    </ol>
  );
}
