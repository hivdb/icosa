import {render} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import BarStack from '../../../src/report/codon-coverage/BarStack';

interface Datum {x: string; a: number; b: number}
const data: Datum[] = [{x: 'one', a: 1, b: 2}, {x: 'two', a: 3, b: 4}];
const scales = {
  x: ({x}: Datum) => x,
  xScale: Object.assign(
    (x: string) => (x === 'one' ? 0 : 20), {bandwidth: () => 10}
  ),
  yScale: (y: number) => 100 - y * 10,
  color: (x: string, key: string) => `${x}-${key}`
};

describe('BarStack', () => {
  it('stacks the values of the keys', () => {
    const {container} = render(
      <svg><BarStack data={data} keys={['a', 'b']} {...scales} /></svg>
    );
    const bars = [...container.querySelectorAll('rect')].map(bar => (
      ['fill', 'x', 'y', 'height', 'width'].map(
        name => bar.getAttribute(name)
      ).join(' ')
    ));
    expect(bars).toEqual([
      'one-a 0 90 9.5 10', 'two-a 20 70 29.5 10',
      'one-b 0 70 19.5 10', 'two-b 20 30 39.5 10'
    ]);
  });

  it.each([
    [(datum: Datum, key: string) => datum[key as 'a' | 'b'] / 2, 5 - 0.5],
    [2, 20 - 0.5]
  ])('can use other values: %s', (value, height) => {
    const children = vi.fn((_stacks: {bars: {height: number}[]}[]) => null);
    render(
      <svg>
        <BarStack data={data} keys={['a']} value={value} {...scales}>
          {children}
        </BarStack>
      </svg>
    );
    expect(children.mock.calls[0][0][0].bars[0].height).toBe(height);
  });
});
