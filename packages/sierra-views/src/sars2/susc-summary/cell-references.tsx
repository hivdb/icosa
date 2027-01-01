import React from 'react';
import {FaEllipsisH} from '@react-icons/all-files/fa/FaEllipsisH';
import Link from '@hivdb/ui/link';
import ExtLink from '@hivdb/ui/link/external';
import {RefLink} from '@hivdb/ui/references';

import type {Reference} from './types';
import style from './style.module.scss';

/** Whether the lists of references on this page are expanded */
let isExpanded = false;
/** Called when that changes */
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    // The next page starts collapsed
    if (listeners.size === 0) {
      isExpanded = false;
    }
  };
};

/** Expand or collapse all lists of references */
const toggleAll = () => {
  isExpanded = !isExpanded;
  listeners.forEach(listener => listener());
};

/**
 * Hook managing the expansion of the reference lists. All of them share it.
 *
 * @returns Tuple containing the current expansion state and a toggle function.
 */
function useToggleExpansion(): [boolean, () => void] {
  return [React.useSyncExternalStore(subscribe, () => isExpanded), toggleAll];
}

/**
 * Props for {@link LabelReferences}.
 *
 * @property children - Optional custom label text.
 */
export interface LabelReferencesProps {
  children?: React.ReactNode;
}

/**
 * Label for reference columns with a toggle to expand or collapse all
 * reference lists.
 */
export function LabelReferences({ children = 'References' }: LabelReferencesProps) {
  const [expansion, toggleExpansion] = useToggleExpansion();
  const onClick = React.useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      toggleExpansion();
    },
    [toggleExpansion]
  );
  return (
    <>
      {children}{' '}
      <a
        className={style['toggle-ref-expansion']}
        onClick={onClick}
        href="#toggle-ref-expansion"
      >
        ({expansion ? 'show less' : 'show more'})
      </a>
    </>
  );
}

/**
 * Props for {@link CellReferences} component.
 *
 * @property refs - List of references associated with the row.
 * @property openRefInNewWindow - Open references in a new browser tab.
 */
export interface CellReferencesProps {
  refs: Reference[];
  openRefInNewWindow?: boolean;
}

/**
 * Renders a list of references with optional expansion and external links.
 */
export default function CellReferences({
  refs,
  openRefInNewWindow = true,
}: CellReferencesProps) {
  const [expansion, toggleExpansion] = useToggleExpansion();
  return (
    <div className={style['cell-references']}>
      <ol data-expanded={expansion}>
        {refs.map(({ refName }) => (
          <li key={refName}>
            {openRefInNewWindow ? (
              <ExtLink href={`/search-drdb/?article=${refName}`}>{refName}</ExtLink>
            ) : (
              <Link to={`/search-drdb/?article=${refName}`}>{refName}</Link>
            )}
            <RefLink name={refName} />
          </li>
        ))}
      </ol>
      {refs.length > 2 && !expansion ? (
        <button className={style['toggle-expansion']} onClick={toggleExpansion}>
          <FaEllipsisH />
        </button>
      ) : null}
    </div>
  );
}
