import React from 'react';
import cx from 'classnames';
import { Group } from '@visx/group';
import { stack as d3stack } from 'd3-shape';
import type { Series, SeriesPoint } from 'd3-shape';
import { Bar } from '@visx/shape';

/**
 * Props for {@link BarStack} component.
 *
 * @template Datum - type of a single data record
 */
export interface BarStackProps<Datum, X extends string | number>
  extends Omit<
    React.SVGAttributes<SVGRectElement>,
    keyof BarStackOwnProps<Datum, X>
  >, BarStackOwnProps<Datum, X> {}

/** A bar of a stack, in pixels */
export interface StackedBar<Datum> {
  bar: SeriesPoint<Datum>;
  key: string;
  index: number;
  height: number;
  width: number;
  x: number | undefined;
  y: number;
  color: string;
}

/** The bars of one key */
export interface StackedBars<Datum> {
  index: number;
  key: string;
  bars: StackedBar<Datum>[];
}

/** Props of {@link BarStack} other than those passed on to each bar. */
interface BarStackOwnProps<Datum, X extends string | number> {
  /** Input data array */
  data: Datum[];
  /** Accessor for x values */
  x: (d: Datum) => X;
  /** Horizontal scale function */
  xScale: ((x: X) => number | undefined) & {bandwidth(): number};
  /** Vertical scale function */
  yScale: (y: number) => number;
  /** Color mapping function */
  color: (x: X, key: string) => string;
  /** Keys for stack */
  keys: string[];
  /** Optional CSS class */
  className?: string;
  /** Top offset */
  top?: number;
  /** Left offset */
  left?: number;
  /** Custom render callback */
  children?: (bars: StackedBars<Datum>[]) => React.ReactNode;
  /** Accessor for lower value */
  y0?: (d: SeriesPoint<Datum>) => number;
  /** Accessor for upper value */
  y1?: (d: SeriesPoint<Datum>) => number;
  /** Stack value accessor */
  value?: ((d: Datum, key: string) => number) | number;
}

/**
 * Render stacked bars for the provided data using d3-shape stack.
 *
 * @param props - {@link BarStackProps} component properties
 * @returns Rendered group of SVG bars
 */
export default function BarStack<Datum, X extends string | number>({
  data,
  className,
  top,
  left,
  x,
  y0 = (d) => d[0],
  y1 = (d) => d[1],
  xScale,
  yScale,
  color,
  keys,
  value,
  children,
  ...restProps
}: BarStackProps<Datum, X>) {
  const stack = d3stack<undefined, Datum, string>();
  if (keys) stack.keys(keys);
  if (typeof value === 'function') stack.value(value);
  else if (value) stack.value(value);

  const stacks: Series<Datum, string>[] = stack.call(undefined, data);

  const barWidth = xScale.bandwidth();

  const barStacks = stacks.map((barStack, i): StackedBars<Datum> => {
    const key = barStack.key;
    return {
      index: i,
      key,
      bars: barStack.map((bar, j) => {
        const barHeight = yScale(y0(bar)) - yScale(y1(bar)) - 0.5;
        const barY = yScale(y1(bar));
        const barX = xScale(x(bar.data));

        return {
          bar,
          key,
          index: j,
          height: barHeight,
          width: barWidth,
          x: barX,
          y: barY,
          color: color(x(bar.data), key)
        };
      })
    };
  });

  if (children) return <>{children(barStacks)}</>;

  return (
    <Group className={cx('vx-bar-stack', className)} top={top} left={left}>
      {barStacks.map((barStack) => {
        return barStack.bars.map(bar => {
          return (
            <Bar
              key={`bar-stack-${barStack.index}-${bar.index}`}
              x={bar.x}
              y={bar.y}
              height={bar.height}
              width={bar.width}
              fill={bar.color}
              {...restProps}
            />
          );
        });
      })}
    </Group>
  );
}
