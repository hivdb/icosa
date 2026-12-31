import React from 'react';
import ReferenceContext from './reference-context';

/** Used outside of a `ReferenceContext` */
const listenToNothing = () => () => {};
const getNoVersion = () => 0;

/**
 * Hook that forces a component update whenever the reference store signals
 * that its data has changed.
 */
export default function useAutoUpdate(): void {
  const ctx = React.useContext(ReferenceContext);
  React.useSyncExternalStore(
    ctx?.listenOnUpdate ?? listenToNothing,
    ctx?.getVersion ?? getNoVersion
  );
}
