import React from 'react';
import {Layer} from 'react-konva';

import PositionGroup from './position-group';

import type ConfigGenerator from '../config-generator';

/** Props for {@link SelectedLayer}. */
interface SelectedLayerProps {
  selectedPositions: number[];
  config: ConfigGenerator;
}

/**
 * Layer displaying selected positions.
 */
export default function SelectedLayer({
  selectedPositions,
  config
}: SelectedLayerProps) {
  const {seqFragment: [posStart, posEnd]} = config;
  return React.useMemo(
    () => <Layer>
      {selectedPositions.filter(
        pos => pos >= posStart && pos <= posEnd
      ).map(pos => (
        <PositionGroup position={pos} config={config} key={pos} />
      ))}
    </Layer>,
    [selectedPositions, config, posStart, posEnd]
  );
}
