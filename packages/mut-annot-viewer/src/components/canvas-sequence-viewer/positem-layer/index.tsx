import React from 'react';
import {Layer} from 'react-konva';

import PositionGroup from './position-group';

import type ConfigGenerator from '../config-generator';

/** Props for {@link PosItemLayer}. */
interface PosItemLayerProps {
  sequence: string;
  config: ConfigGenerator;
}

/**
 * Layer rendering all position items for the current sequence fragment.
 */
export default function PosItemLayer({
  sequence,
  config: {
    seqFragment: [posStart, posEnd]
  },
  config
}: PosItemLayerProps) {

  const seqFragment = sequence.slice(posStart - 1, posEnd);

  return React.useMemo(
    () => <Layer>
      {Array.from(seqFragment).map((residue, pos0) => (
        <PositionGroup
         key={pos0}
         config={config}
         position={pos0 + posStart}
         residue={residue} />
      ))}
    </Layer>,
    [config, posStart, seqFragment]
  );
}
