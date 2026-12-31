import React from 'react';
import ReferenceContext from './reference-context';
import useAutoUpdate from './use-auto-update';

/** Props of {@link LoadReferences} */
export interface LoadReferencesProps {
  /** Called when the references are complete */
  onLoad?: () => void;
}

const doNothing = () => undefined;

/**
 * Helper component that triggers loading of reference data. When a
 * `refDataLoader` component is provided via context it will be rendered and
 * supplied with the current references and setter functions.
 */
export default function LoadReferences({ onLoad = doNothing }: LoadReferencesProps) {
  const context = React.useContext(ReferenceContext);

  useAutoUpdate();

  const LoaderComponent = context?.refDataLoader;
  // There is nothing to load
  React.useEffect(() => {
    if (!LoaderComponent) {
      onLoad();
    }
  }, [LoaderComponent, onLoad]);

  if (context !== null && LoaderComponent) {
    return React.createElement(LoaderComponent, {
      onLoad: () => {
        context.setLoaded();
        onLoad();
      },
      setReference: context.setReference,
      references: context.getAllReferences()
    });
  }
  return null;
}
