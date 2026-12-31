import React from 'react';

import ReferenceContext from './reference-context';

/** Props of {@link RefDefinition}. Without a name, the authors and year are one. */
export interface RefDefinitionProps {
  name?: string;
  identifier?: string;
  authors?: string;
  year?: string;
  title?: string;
  journal?: string;
  medlineId?: string;
  url?: string;
  children?: React.ReactNode;
}

/**
 * Registers a reference definition with the {@link ReferenceContext}.
 * The component itself renders nothing.
 */
export default function RefDefinition({
  name,
  identifier,
  ...ref
}: RefDefinitionProps): React.JSX.Element {
  let myName = name || identifier;
  if (!myName) {
    const { authors, year } = ref;
    myName = `${authors?.split(' ', 2)[0]}${year}`;
  }

  const reference = React.useContext(ReferenceContext);

  React.useEffect(() => {
    reference?.setReference(myName, ref, /* incr= */ false);
  }, [myName, ref, reference]);

  return <></>;
}
