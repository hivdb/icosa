import React from 'react';
import {useRouter} from 'found';

import type {CurrentSelected} from './analysis-types';

/**
 * Find which item is open: the one named in the URL, or else the first one.
 *
 * @param items - The sequences, sequence reads or patterns
 * @param getName - Get the name of an item, a function outside of components
 * @param lazyLoad - If false, all items are shown at once and the name in the
 *   URL is not used
 * @returns The index and name, or an empty object if there are no items, in
 *   which case there is nothing to render
 */
export default function useCurrentSelected<Item>(
  items: Item[] | undefined,
  getName: (item: Item) => string,
  lazyLoad: boolean
): CurrentSelected {
  const {match: {location}} = useRouter();
  const queryName: string | undefined = location?.query?.name;

  return React.useMemo(
    () => {
      if (!items || items.length === 0) {
        return {} as CurrentSelected;
      }
      const index = lazyLoad && queryName ? Math.max(
        0,
        items.findIndex(item => getName(item) === queryName)
      ) : 0;
      return {index, name: getName(items[index])};
    },
    [items, getName, lazyLoad, queryName]
  );
}
