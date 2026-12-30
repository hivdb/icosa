import React from 'react';

/**
 * Test-only shim for `react-konva` to avoid native `canvas` bindings.
 * These lightweight components render simple DOM wrappers so modules that import
 * `react-konva` can be evaluated in Vitest/JSDOM without pulling in Node-canvas.
 */

type StageProps = React.PropsWithChildren<Record<string, unknown>>;
type KonvaHandler = (event: {evt: Event}) => void;

/**
 * The mouse works on the canvas, as in a browser. Konva's handlers get an object
 * with the event of the browser.
 */
export const Stage: React.FC<StageProps> = ({children, ...rest}) => (
  <div data-testid="react-konva-stage" {...Object.fromEntries(
    Object.entries(rest).map(([name, value]) => [
      name,
      typeof value === 'function' ?
        (event: React.SyntheticEvent) => (
          (value as KonvaHandler)({evt: event.nativeEvent})
        ) : value
    ])
  )}>
    <canvas />
    {children}
  </div>
);

export const Layer: React.FC<React.PropsWithChildren<Record<string, unknown>>> = ({children, ...rest}) => (
  <div data-testid="react-konva-layer" {...rest}>
    {children}
  </div>
);

export const Group: React.FC<React.PropsWithChildren<Record<string, unknown>>> = ({children, ...rest}) => (
  <div data-testid="react-konva-group" {...rest}>
    {children}
  </div>
);

export const Rect: React.FC<Record<string, unknown>> = props => (
  <div data-testid="react-konva-rect" {...props} />
);

export const Circle: React.FC<Record<string, unknown>> = props => (
  <div data-testid="react-konva-circle" {...props} />
);

interface TextProps extends Record<string, unknown> {
  text?: string;
  fontSize?: number;
  ref?: React.Ref<{getWidth: () => number}>;
}

/** Every letter is half as wide as the font size. */
export const Text: React.FC<TextProps> = ({text = '', ref, ...rest}) => {
  const {fontSize = 0} = rest;
  React.useImperativeHandle(
    ref, () => ({getWidth: () => text.length * fontSize / 2}), [text, fontSize]
  );
  return <span data-testid="react-konva-text" {...rest}>{text}</span>;
};

export default {
  Stage,
  Layer,
  Group,
  Rect,
  Circle,
  Text
};

