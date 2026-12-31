import React from 'react';

import type {RefDataLoaderProps} from '@hivdb/ui/references';

/** Props of {@link DebugRefDataLoader}, like those of any `RefDataLoader` */
export type DebugRefDataLoaderProps =
  Omit<RefDataLoaderProps, 'onLoad'> & {
    onLoad?: RefDataLoaderProps['onLoad'];
  };

/**
 * Provide the references which are given as a prop, instead of loading them.
 * Only for development: in production, none are provided.
 */
export default function DebugRefDataLoader({
  references,
  setReference,
  onLoad
}: DebugRefDataLoaderProps) {
  React.useEffect(
    () => {
      if (process.env.NODE_ENV !== 'production') {
        for (const ref of references) {
          setReference(ref.name, {...ref}, false);
        }
      }
      onLoad?.();
    },
    // Only once, like loading them
    [] // eslint-disable-line react-hooks/exhaustive-deps
  );
  return null;
}
