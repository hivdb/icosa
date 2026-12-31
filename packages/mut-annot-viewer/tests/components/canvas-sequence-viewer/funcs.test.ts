import {describe, expect, it} from 'vitest';

import * as funcs
  from '../../../src/components/canvas-sequence-viewer/funcs';

const {
  getExtraAnnotNamesByPositions, getPosAnnotAAs, getPosAnnotVal
} = funcs;

const domain: any = {name: 'domain', level: 'position'};
const drm: any = {name: 'drm', level: 'aminoAcid'};
const both: any = {name: 'both'};

const position = (pos: number, ...annotations: any[]): any => (
  {position: pos, annotations}
);

const p1 = position(
  1, {name: 'domain', value: 'RBD'}, {name: 'drm', aminoAcids: ['K', 'Q']}
);
const p2 = position(2, {name: 'domain'}, {name: 'both', value: 'x'});
const p3 = position(3, {name: 'domain', value: 'NTD'});

describe('annotations of a position', () => {
  it('has a value for annotations of the position', () => {
    expect(getPosAnnotVal(domain, p1)).toBe('RBD');
    expect(getPosAnnotVal(domain, p2)).toBeNull();
    expect(getPosAnnotVal(both, p2)).toBe('x');
    expect(getPosAnnotVal(both, p1)).toBeNull();
    expect(getPosAnnotVal(drm, p1)).toBeNull();
  });

  it('has amino acids for annotations of amino acids', () => {
    expect(getPosAnnotAAs(drm, p1)).toEqual(['K', 'Q']);
    expect(getPosAnnotAAs(drm, p2)).toEqual([]);
    expect(getPosAnnotAAs(both, p2)).toEqual([]);
    expect(getPosAnnotAAs(domain, p1)).toEqual([]);
  });

  it('has none without a position or an annotation', () => {
    expect(getPosAnnotVal(undefined, p1)).toBeNull();
    expect(getPosAnnotVal(domain, undefined)).toBeNull();
    expect(getPosAnnotAAs(undefined, p1)).toEqual([]);
    expect(getPosAnnotAAs(drm, undefined)).toEqual([]);
  });

  it('lists the names of the annotations of each position', () => {
    expect(getExtraAnnotNamesByPositions(
      {1: p1, 2: p2, 3: p3},
      [domain, drm, {...both, level: 'position'}]
    )).toEqual({1: ['domain'], 2: ['both'], 3: ['domain']});
  });
});
