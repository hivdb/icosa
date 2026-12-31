import {describe, expect, it} from 'vitest';

import compareASIs from '../src/score-comparator/compare-asis';

const drug = (drugName: string, result?: unknown, SIR = 'S', order = 1) => ({
  drugName,
  highestLevel: {SIR, order},
  conditions: result === undefined ? undefined : [{result}, {result: 0}]
});

const gene = (geneName: string, drugClassName: string, ...drugs: any[]) => (
  {geneName, drugClasses: [{drugClassName, drugs}]}
);

/** Compare two algorithms which always have the same results */
function compare(oldResults: any[], newResults: any[]) {
  const asked: string[][] = [];
  const algorithm = (results: any[]): any => ({
    evaluate: (mutations: string[]) => {
      asked.push(mutations);
      return results;
    }
  });
  const [{genes}] = compareASIs(
    algorithm(oldResults), algorithm(newResults),
    [{gene: 'RT', pattern: ['M184V', 'K65R'], count: 3}]
  );
  expect(asked).toEqual(Array(2).fill(['RT:M184V', 'RT:K65R']));
  return genes;
}

describe('compareASIs', () => {
  it('compares the drugs of both', () => {
    const [{drugClasses: [{drugs}]}] = compare(
      [gene('RT', 'NRTI', drug('ABC', 15), drug('AZT', 60, 'R', 5))],
      [gene('RT', 'NRTI', drug('ABC', 15), drug('AZT', 30, 'I', 4))]
    );
    expect(drugs).toEqual([
      {
        drugName: 'ABC', oldSIR: 'S', newSIR: 'S', oldLevel: 1, newLevel: 1,
        oldScore: 15, newScore: 15,
        sirChanged: false, levelChanged: false, scoreChanged: false
      },
      {
        drugName: 'AZT', oldSIR: 'R', newSIR: 'I', oldLevel: 5, newLevel: 4,
        oldScore: 60, newScore: 30,
        sirChanged: true, levelChanged: true, scoreChanged: true
      }
    ]);
  });

  it('has null for a drug that only one of them has', () => {
    const [{drugClasses: [{drugs}]}] = compare(
      [gene('RT', 'NRTI', drug('DDI', 10))],
      [gene('RT', 'NRTI', drug('TAF', 20))]
    );
    expect(drugs).toMatchObject([
      {drugName: 'DDI', oldScore: 10, newScore: null, newSIR: null},
      {drugName: 'TAF', oldScore: null, newScore: 20, oldLevel: null}
    ]);
  });

  it('has the drug classes and the genes that only one of them has', () => {
    const genes = compare(
      [gene('RT', 'NRTI', drug('ABC', 1)), gene('PR', 'PI', drug('ATV', 1))],
      [gene('RT', 'NNRTI', drug('EFV', 1)), gene('CA', 'CAI', drug('LEN', 1))]
    );
    expect(genes.map(({geneName, drugClasses}) => [
      geneName, drugClasses.map(({drugClassName}) => drugClassName)
    ])).toEqual([
      ['RT', ['NRTI', 'NNRTI']], ['PR', ['PI']], ['CA', ['CAI']]
    ]);
  });

  it('has no score for levels, and 0 without conditions', () => {
    const [{drugClasses: [{drugs}]}] = compare(
      [gene('RT', 'NRTI', drug('ABC', 'High'))],
      [gene('RT', 'NRTI', drug('ABC'))]
    );
    expect(drugs[0]).toMatchObject({oldScore: null, newScore: 0});
  });
});
