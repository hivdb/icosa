import React from 'react';
import {Layer} from 'react-konva';

import PositionGroup from './position-group';

import type ConfigGenerator from '../config-generator';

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
  return React.useMemo(
    () => <Layer>
      {selectedPositions.map(pos => (
        <PositionGroup position={pos} config={config} key={pos} />
      ))}
    </Layer>,
    [selectedPositions, config]
  );
}
