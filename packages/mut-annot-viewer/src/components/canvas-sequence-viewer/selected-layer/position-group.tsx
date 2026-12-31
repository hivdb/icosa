import React from 'react';
import {Group, Rect} from 'react-konva';

import type ConfigGenerator from '../config-generator';

/** Props for {@link PositionGroup}. */
interface PositionGroupProps {
  position: number;
  config: ConfigGenerator;
}

/**
 * Highlight a selected position using stroke and background colors.
 */
export default function PositionGroup({
  position: pos,
  config: {
    posItemSizePixel,
    pos2Coord,
    strokeWidthPixel,
    selectedStrokeColor,
    selectedBackgroundColor
  }
}: PositionGroupProps) {
  return React.useMemo(
    () => <Group {...pos2Coord(pos)}>
      <Rect
       x={0}
       y={0}
       width={posItemSizePixel}
       height={posItemSizePixel}
       fill={selectedBackgroundColor} />
      <Rect
       x={-strokeWidthPixel / 2}
       y={-strokeWidthPixel / 2}
       width={posItemSizePixel + strokeWidthPixel}
       height={posItemSizePixel + strokeWidthPixel}
       stroke={selectedStrokeColor}
       strokeWidth={strokeWidthPixel} />
    </Group>,
    [
      selectedBackgroundColor,
      pos,
      pos2Coord,
      posItemSizePixel,
      selectedStrokeColor,
      strokeWidthPixel
    ]
  );
}
