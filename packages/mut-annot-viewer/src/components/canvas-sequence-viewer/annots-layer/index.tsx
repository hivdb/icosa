import React from 'react';
import {Layer} from 'react-konva';

import PosAnnotGroup from './posannot-group';

import type ConfigGenerator from '../config-generator';
import type {UnderscoreAnnotAtCoord} from '../config-generator';

/** Props for {@link AnnotsLayer}. */
interface AnnotsLayerProps {
  hoverUSAnnot: UnderscoreAnnotAtCoord;
  config: ConfigGenerator;
}

/**
 * Layer containing underscore annotation groups.
 */
export default function AnnotsLayer({hoverUSAnnot, config}: AnnotsLayerProps) {

  return React.useMemo(
    () => <Layer>
      <PosAnnotGroup {...{hoverUSAnnot, config}} />
    </Layer>,
    [hoverUSAnnot, config]
  );

}
