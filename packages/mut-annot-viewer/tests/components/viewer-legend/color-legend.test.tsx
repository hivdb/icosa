import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';

import LegendContext from '../../../src/components/legend-context';
import ColorLegend from '../../../src/components/viewer-legend/color-legend';
import type {Annotation, Citation, Position} from '../../../src/types';

const epitope = {name: 'epitope', level: 'position'} as Annotation;
const position = (
  pos: number, annotVal: string, annotDesc = '', citationIds: string[] = []
) => ({
  position: pos,
  annotations: [{name: 'epitope', value: annotVal, description: annotDesc,
    citationIds}]
}) as unknown as Position;

const positionLookup = Object.fromEntries([
  position(1, 'A', 'short', ['1.1']),
  position(2, 'A', 'short'),
  position(3, 'A', 'short', ['1.1']),
  position(5, 'A', 'short'),
  position(9, 'A', 'short'),
  position(7, 'B', 'a long description')
].map(pos => [pos.position, pos]));

const citations = {
  '1.1': {citationId: 1, sectionId: 1, doi: '10.1/x', author: 'Doe', year: 2020}
} as unknown as Record<string, Citation>;

function renderLegend(
  props: Partial<React.ComponentProps<typeof ColorLegend>>
) {
  const context = {
    colorBoxAnnotColorLookup: {A: {stroke: 'red', bg: 'pink'}},
    aminoAcidsCatColorLookup: {drm: 'blue'}
  } as unknown as React.ContextType<typeof LegendContext.ContextObj>;
  return render(
    <LegendContext.ContextObj.Provider value={context}>
      <ColorLegend
        seqFragment={[1, 10]}
        positionLookup={positionLookup}
        aminoAcidsCats={[]}
        citations={citations}
        {...props}
      />
    </LegendContext.ContextObj.Provider>
  );
}

const category = (name: string, display?: string | boolean) => (
  {name, display, annotStyle: 'aminoAcids'}
) as React.ComponentProps<typeof ColorLegend>['aminoAcidsCats'][number];

describe('ColorLegend', () => {
  it('lists the positions of the colors', () => {
    const {container} = renderLegend({colorBoxAnnotDef: epitope});
    expect(container.textContent).toContain('A(1-3, 5 and 9, short)');
    expect(container.textContent).toContain('B(7)a long description');
  });

  it('has no colors without an annotation', () => {
    const {container} = renderLegend({});
    expect(container.textContent).toBe('Legend:None');
  });

  it('describes circles with their citations', () => {
    renderLegend({circleInBoxAnnotDef: epitope});
    expect(screen.getByText('epitope')).toBeTruthy();
    expect(screen.getByRole('link', {name: /Doe 2020/}))
      .toHaveProperty('href', 'https://doi.org/10.1/x');
    expect(screen.getByRole('listitem').textContent).toContain('(1, 3)');
  });

  it('can hide the citations', () => {
    renderLegend({
      circleInBoxAnnotDef: {...epitope, label: 'Epitopes', hideCitations: true}
    });
    expect(screen.getByText('Epitopes')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('describes the amino acid categories unless they are hidden', () => {
    const {container} = renderLegend({aminoAcidsCats: [
      category('drm'), category('other', 'Other mutations'),
      category('hidden', false)
    ]});
    expect(container.textContent).toBe('Legend:NoneXX← drmXX← Other mutations');
  });
});
