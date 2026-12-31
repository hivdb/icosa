import React from 'react';
import {Group, Text} from 'react-konva';
import type {Text as KonvaText} from 'konva/lib/shapes/Text';

import type ConfigGenerator from '../config-generator';

interface UnderscoreAnnotGroupProps {
  annotName: string;
  x: number;
  y: number;
  config: ConfigGenerator;
}

/**
 * Hover tooltip for underscore annotations.
 */
export default function UnderscoreAnnotGroup({
  annotName,
  x,
  y,
  config: {
    canvasWidthPixel,
    posItemSizePixel,
    hoverUnderscoreAnnotOffsetPixel,
    hoverTextFontSizePixel,
    hoverTextColor,
    fontFamily
  }
}: UnderscoreAnnotGroupProps) {
  const textRef = React.useRef<KonvaText>(null);
  const [currentWidth, setCurrentWidth] = React.useState(posItemSizePixel);

  React.useEffect(
    () => setCurrentWidth(textRef.current?.width() ?? posItemSizePixel),
    [posItemSizePixel]
  );

  const textOffset = React.useMemo(
    () => ({
      x: Math.min(0, canvasWidthPixel - x - currentWidth),
      y: hoverUnderscoreAnnotOffsetPixel.y
    }),
    [x, currentWidth, canvasWidthPixel, hoverUnderscoreAnnotOffsetPixel.y]
  );

  // change stroke color of rect
  return (
    <Group x={x} y={y}>
      <Text
       x={textOffset.x}
       y={textOffset.y}
       stroke="white"
       strokeWidth={4}
       fontSize={hoverTextFontSizePixel}
       fontFamily={fontFamily}
       fill={hoverTextColor}
       align="center"
       text={annotName} />
      <Text
       ref={textRef}
       x={textOffset.x}
       y={textOffset.y}
       data-annot={annotName}
       fontSize={hoverTextFontSizePixel}
       fontFamily={fontFamily}
       fill={hoverTextColor}
       align="center"
       text={annotName} />
    </Group>
  );
}
