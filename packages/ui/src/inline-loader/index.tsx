import React from 'react';

import Loader from '../loader';

/** Small animation inside of a text while something is loading */
export default function InlineLoader(
  props: React.ComponentProps<typeof Loader>
) {
  return <Loader {...props} inline />;
}

