import {useState} from 'react';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import CanvasSequenceViewer from '../../../src/components/canvas-sequence-viewer';
import LegendContext from '../../../src/components/legend-context';
import type {AnnotCategory, Annotation, Position} from '../../../src/types';

const SEQUENCE = 'ACDEFGHIKLMNPQRSTVWY';
// Five positions of 40 pixels and margins of 8 pixels fit in one row
const WIDTH = 250;

const CATEGORIES: AnnotCategory[] = [
  {name: 'domains', annotStyle: 'colorBox'},
  {name: 'receptor', annotStyle: 'circleInBox'},
  {name: 'epitopes', annotStyle: 'underscore'},
  {name: 'variants', annotStyle: 'aminoAcids', color: '#483d8b'},
  {name: 'escape', annotStyle: 'aminoAcids'},
  {name: 'notes', annotStyle: 'hide'}
];

const ANNOTATIONS: Annotation[] = [
  {name: 'domain', level: 'position', colorRules: ['^Head']},
  {name: 'contact', level: 'position'},
  {name: 'mAb 1', level: 'position'},
  {name: 'mAb 2', level: 'position'},
  {name: 'mAb 3', level: 'aminoAcid'},
  {name: 'Alpha', level: 'aminoAcid'},
  {name: 'Beta', level: 'aminoAcid'},
  {name: 'drms', level: 'aminoAcid'}
];

const SELECTED = {
  domains: ['domain'],
  receptor: ['contact'],
  epitopes: ['mAb 1', 'mAb 2', 'mAb 3'],
  variants: ['Alpha', 'Beta'],
  escape: ['drms'],
  notes: ['note']
};

const POSITIONS: Record<number, Position> = {};
function annotate(
  name: string, positions: number[], rest: {value?: string, aminoAcids?: string[]}
) {
  for (const position of positions) {
    POSITIONS[position] ??= {position, annotations: []};
    POSITIONS[position].annotations.push({name, citationIds: [], ...rest});
  }
}
annotate('domain', [1, 2], {value: 'Tail'});
annotate('domain', [3, 4], {value: 'Head A'});
annotate('domain', [5], {value: 'Loop'});
annotate('contact', [4, 6], {value: 'yes'});
annotate('mAb 1', [4, 5, 6, 7, 9], {value: 'yes'});
annotate('mAb 2', [6, 7, 8], {value: 'yes'});
annotate('mAb 3', [8], {aminoAcids: ['K']});
annotate('Alpha', [4], {aminoAcids: ['K', 'd']});
annotate('Beta', [4], {aminoAcids: ['K', 'A']});
annotate('drms', [4, 12], {aminoAcids: ['i']});

const onChange = vi.fn();
const onUpdate = vi.fn();

function Viewer({fragment = [1, 20]}: {fragment?: [number, number]}) {
  const [selected, setSelected] = useState<number[]>([]);
  return <LegendContext.ContextObj value={{onUpdate} as any}>
    <CanvasSequenceViewer
     size="large"
     sequence={SEQUENCE}
     seqFragment={fragment}
     annotations={ANNOTATIONS}
     annotCategories={CATEGORIES}
     curAnnotNameLookup={SELECTED}
     positionLookup={POSITIONS}
     selectedPositions={selected}
     noBlurSelector="[data-no-blur]"
     onChange={positions => {
       onChange(positions);
       setSelected(positions);
     }} />
    <button data-no-blur>keep</button>
    <button>elsewhere</button>
  </LegendContext.ContextObj>;
}

async function show(fragment?: [number, number]) {
  render(<Viewer fragment={fragment} />);
  const stage = await screen.findByTestId('react-konva-stage');
  // let it add its listeners to the document
  await act(async () => {});
  return stage.querySelector('canvas')!;
}

/** Layers of the canvas from the back to the front */
const layer = (name: 'annotations' | 'positions' | 'hover' | 'selected') => (
  screen.getAllByTestId('react-konva-layer')[
    ['annotations', 'positions', 'hover', 'selected'].indexOf(name)
  ]
);

/** The box of a position */
const box = (position: number) => (
  Array.from(layer('positions').children).find(group => (
    group.querySelector('span')!.textContent === `${position}`
  ))!
);

const numbers = (element: Element, ...names: string[]) => names.map(
  name => Math.round(Number(element.getAttribute(name)))
);

/** The place of the mouse in the middle of a position */
const at = (position: number, dy = 20) => {
  const [x, y] = numbers(box(position), 'x', 'y');
  return {clientX: x + 20, clientY: y + dy};
};

const hovered = () => (
  Array.from(layer('hover').querySelectorAll('[data-position]'))
    .map(({textContent}) => Number(textContent))
);

/** Positions with a frame, by their place in the canvas */
const framed = () => {
  const places = Object.fromEntries(
    Array.from(SEQUENCE).map((_, idx) => idx + 1)
      .filter(position => box(position))
      .map(position => [numbers(box(position), 'x', 'y').join(), position])
  );
  return Array.from(layer('selected').children)
    .map(group => places[numbers(group, 'x', 'y').join()]);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
    .mockReturnValue(WIDTH);
  vi.stubGlobal('scrollTo', vi.fn());
  Object.defineProperty(document, 'fonts', {
    configurable: true, value: {load: vi.fn(async () => [])}
  });
});

describe('drawing', () => {
  it('puts five positions in a row', async () => {
    const stage = await show();
    expect(numbers(stage.parentElement!, 'width')).toEqual([WIDTH]);
    expect([1, 2, 5, 6, 20].map(
      position => numbers(box(position), 'x', 'y')
    )).toEqual([
      [8, 13],
      [56, 13],
      [200, 13],
      // the first row has room for an epitope and four amino acids
      [8, 154],
      [200, 300]
    ]);
    expect(box(4).textContent).toBe('4EAKdelins');
  });

  it('only draws the fragment', async () => {
    await show([6, 12]);
    expect(layer('positions').children).toHaveLength(7);
    expect(numbers(box(6), 'x', 'y')).toEqual([8, 13]);
    expect(box(5)).toBeUndefined();
    // mAb 1 starts before the fragment
    expect(numbers(
      layer('annotations').querySelector('[fill]')!, 'x', 'width'
    )).toEqual([8, 88]);
  });

  it('marks positions with colors and circles', async () => {
    await show();
    const fill = (position: number) => (
      box(position).querySelector('[data-testid=react-konva-rect][fill]')
        ?.getAttribute('fill')
    );
    expect(fill(1)).toBe(fill(2));
    expect(new Set([1, 3, 5].map(fill)).size).toBe(3);
    expect(fill(6)).toBeUndefined();
    const circle = (position: number) => (
      box(position).querySelector('[data-testid=react-konva-circle]')
        ?.getAttribute('fill')
    );
    // black on a gray box, white on a colored one
    expect([1, 4, 6].map(circle)).toEqual([undefined, '#fff', '#000']);
    expect(box(4).querySelectorAll('span')[1].getAttribute('fill'))
      .toBe('#000');
    expect(box(6).querySelectorAll('span')[1].getAttribute('fill'))
      .toBe('#fff');
  });

  it('underlines the epitopes without overlaps', async () => {
    await show();
    const lines = Array.from(
      layer('annotations').querySelectorAll('[fill]')
    ).map(line => [
      line.getAttribute('fill'), ...numbers(line, 'x', 'y', 'width')
    ]);
    const [color1, color2, color3] = [lines[0][0], lines[3][0], lines[4][0]];
    expect(new Set([color1, color2, color3]).size).toBe(3);
    expect(lines).toEqual([
      // mAb 1: 4 to 7 in two rows, then 9
      [color1, 152, 58, 88],
      [color1, 8, 199, 88],
      [color1, 152, 199, 40],
      // mAb 2 is below
      [color2, 8, 209, 136],
      [color3, 104, 199, 40]
    ]);
  });

  it('tells the legend which colors it used', async () => {
    await show();
    const {
      colorBoxAnnotColorLookup, underscoreAnnotColorLookup,
      aminoAcidsCatColorLookup
    } = onUpdate.mock.lastCall![0];
    expect(Object.keys(colorBoxAnnotColorLookup).sort())
      .toEqual(['Head A', 'Loop', 'Tail']);
    expect(Object.keys(underscoreAnnotColorLookup)).toEqual(SELECTED.epitopes);
    expect(aminoAcidsCatColorLookup).toEqual({
      variants: '#483d8b', escape: expect.stringMatching(/^#/)
    });
  });

  it('adapts to the size of the window', async () => {
    await show();
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(WIDTH * 2);
    fireEvent(window, new Event('resize'));
    await waitFor(() => expect(numbers(box(10), 'x', 'y')).toEqual([440, 13]));
  });
});

describe('mouse', () => {
  it('shows the position under the mouse', async () => {
    const stage = await show();
    fireEvent.mouseMove(stage, at(8));
    expect(hovered()).toEqual([8]);
    // right and left of a row, below the last one
    fireEvent.mouseMove(stage, {...at(5), clientX: WIDTH});
    expect(hovered()).toEqual([5]);
    fireEvent.mouseMove(stage, {...at(6), clientX: 0});
    expect(hovered()).toEqual([6]);
    fireEvent.mouseOut(stage, {clientX: -1, clientY: 20});
    expect(hovered()).toEqual([]);
  });

  it('shows all positions of the epitope under the mouse', async () => {
    const stage = await show();
    fireEvent.mouseMove(stage, at(6, 47));
    expect(hovered()).toEqual([4, 5, 6, 7, 9]);
    expect(layer('hover').querySelector('[data-annot]')!.textContent)
      .toBe('mAb 1');
    expect(Array.from(layer('annotations').querySelectorAll('[opacity]'))
      .map(line => line.getAttribute('opacity')))
      .toEqual(['1', '1', '1', '0.2', '0.2']);
    fireEvent.mouseMove(stage, at(6));
    expect(layer('hover').querySelector('[data-annot]')).toBeNull();
  });

  const drag = (stage: Element, from: number, to: number, keys = {}) => {
    fireEvent.mouseDown(stage, {...at(from), ...keys});
    fireEvent.mouseMove(stage, {...at(to), ...keys});
    fireEvent.mouseUp(stage, {...at(to), ...keys});
  };
  const click = (stage: Element, position: number, keys = {}) => {
    fireEvent.mouseDown(stage, {...at(position), ...keys});
    fireEvent.mouseUp(stage, {...at(position), ...keys});
  };

  it('selects one position, or many by dragging', async () => {
    const stage = await show();
    click(stage, 3);
    expect(framed()).toEqual([3]);
    drag(stage, 9, 6);
    expect(framed()).toEqual([6, 7, 8, 9]);
    expect(onChange).toHaveBeenLastCalledWith([6, 7, 8, 9]);
    // without the button nothing changes
    fireEvent.mouseMove(stage, at(12));
    expect(framed()).toEqual([6, 7, 8, 9]);
  });

  it('adds to the selection with the Ctrl or Cmd key', async () => {
    const stage = await show();
    click(stage, 3);
    click(stage, 10, {ctrlKey: true});
    expect(framed()).toEqual([3, 10]);
    drag(stage, 12, 14, {metaKey: true});
    expect(framed()).toEqual([3, 10, 12, 13, 14]);
  });

  it('extends the selection with the Shift key', async () => {
    const stage = await show();
    click(stage, 3);
    click(stage, 6, {shiftKey: true});
    expect(framed()).toEqual([3, 4, 5, 6]);
    drag(stage, 6, 1, {shiftKey: true});
    expect(framed()).toEqual([1, 2, 3]);
  });

  it('ignores the mouse outside of the canvas', async () => {
    const stage = await show();
    const outside = {clientX: 20, clientY: 5000};
    fireEvent.mouseDown(stage, outside);
    expect(framed()).toEqual([]);
    fireEvent.mouseDown(stage, at(3));
    fireEvent.mouseMove(stage, outside);
    fireEvent.mouseMove(stage, at(4));
    fireEvent.mouseUp(stage, outside);
    expect(framed()).toEqual([3, 4]);
  });

  it('ends the selection by a click elsewhere', async () => {
    const stage = await show();
    click(stage, 3);
    fireEvent.mouseDown(screen.getByText('keep'));
    expect(framed()).toEqual([3]);
    fireEvent.mouseDown(screen.getByText('elsewhere'));
    expect(framed()).toEqual([]);
    expect(onChange).toHaveBeenLastCalledWith([]);
  });
});

describe('keyboard', () => {
  /** The selection follows the keys with a delay */
  const press = async (key: string, target: Element, options = {}) => {
    fireEvent.keyDown(target, {key, ...options});
    await act(() => new Promise(resolve => {
      setTimeout(resolve, 100);
    }));
    return framed();
  };
  const container = (stage: Element) => (
    stage.closest('[tabindex]') as HTMLElement
  );

  it('moves the selection', async () => {
    const canvas = container(await show());
    expect(await press('ArrowDown', document.body)).toEqual([1]);
    expect(document.activeElement).toBe(canvas);
    expect(await press('ArrowRight', canvas)).toEqual([2]);
    expect(await press('ArrowDown', canvas)).toEqual([7]);
    expect(await press('ArrowLeft', canvas)).toEqual([6]);
    expect(await press('ArrowUp', canvas)).toEqual([1]);
    // there is nothing above
    expect(await press('ArrowUp', canvas)).toEqual([1]);
    expect(await press('End', canvas)).toEqual([20]);
    expect(await press('Home', canvas)).toEqual([1]);
    expect(await press('PageDown', canvas)).toEqual([20]);
    expect(await press('PageUp', canvas)).toEqual([1]);
    expect(await press('a', canvas)).toEqual([1]);
  });

  it('extends the selection with the Shift key', async () => {
    const canvas = container(await show());
    await press('End', document.body);
    const shiftKey = true;
    expect(await press('ArrowLeft', canvas, {shiftKey})).toEqual([19, 20]);
    expect(await press('ArrowUp', canvas, {shiftKey}))
      .toEqual([14, 15, 16, 17, 18, 19, 20]);
    expect(await press('ArrowDown', canvas, {shiftKey})).toEqual([19, 20]);
  });

  it('ends the selection with the Escape key', async () => {
    await show();
    await press('End', document.body);
    fireEvent.keyUp(document, {key: 'Escape'});
    expect(framed()).toEqual([]);
  });

  it('starts at the first position with the Tab key', async () => {
    const canvas = container(await show());
    canvas.focus();
    fireEvent.keyUp(canvas, {key: 'Tab'});
    await waitFor(() => expect(framed()).toEqual([1]));
    canvas.blur();
    fireEvent.keyUp(document, {key: 'Tab'});
    await waitFor(() => expect(framed()).toEqual([]));
  });

  it('leaves the keys to other elements', async () => {
    await show();
    const button = screen.getByText('keep');
    button.focus();
    expect(await press('ArrowDown', button)).toEqual([]);
    expect(await press('End', button)).toEqual([]);
  });

  it('scrolls to the position', async () => {
    const canvas = container(await show());
    vi.stubGlobal('innerHeight', 300);
    await press('End', document.body);
    // The footer covers 112 pixels at the bottom of the window
    expect(scrollTo).toHaveBeenLastCalledWith(
      {top: expect.closeTo(299.6 + 53.3 - (300 - 112), 0)}
    );
    vi.spyOn(canvas, 'getBoundingClientRect')
      .mockReturnValue({y: -200} as DOMRect);
    await press('Home', canvas);
    expect(scrollTo).toHaveBeenLastCalledWith({top: expect.closeTo(-200, 0)});
  });
});
