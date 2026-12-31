import {describe, expect, it} from 'vitest';

import xmlResistance
  from '../../../src/views/hiv/tabular-report-by-sequences/hiv-xml-resistance';

const drug = (name: string) => (
  {name, displayAbbr: `${name}/r`, fullName: name.toLowerCase()}
);

const allGenes = [
  {
    name: 'PR', refSequence: 'PQVT',
    drugClasses: [{name: 'PI', drugs: [drug('ATV'), drug('DRV')]}]
  },
  {name: 'IN', refSequence: 'FLDG', drugClasses: []}
];

const mutation = {
  primaryType: 'Other', isInsertion: false, isDeletion: false,
  isUnusual: false, isApobecMutation: false, text: 'L90M', reference: 'L',
  position: 90, triplet: 'ATG', displayAAs: 'M', insertedNAs: ''
};

const inGene = (name: string, position: number, more = {}) => (
  {gene: {name}, position, ...more}
);

const L90M = {mutations: [{text: 'L90M'}], score: 25};
const pair = {mutations: [{text: 'L90M'}, {text: 'V82A'}], score: null};

const sequence = {
  inputSequence: {MD5: 'md5', header: 'seq1', sequence: 'ACGT'},
  bestMatchingSubtype: {display: 'B', distance: 0.05},
  availableGenes: [{name: 'PR'}, {name: 'IN'}, {name: 'CA'}],
  insertions: [1], deletions: [1, 2],
  frameShifts: [inGene('PR', 5, {size: 1}), inGene('IN', 6, {size: 2})],
  ambiguousMutations: [inGene('PR', 11), inGene('IN', 12)],
  stopCodons: [inGene('PR', 21), inGene('IN', 22)],
  apobecMutations: [inGene('PR', 31), inGene('IN', 32)],
  alignedGeneSequences: [{
    gene: {name: 'PR'}, alignedNAs: 'CCT', alignedAAs: 'P',
    firstAA: 1, lastAA: 99,
    mutations: [
      mutation,
      {...mutation, primaryType: 'NRTI', isUnusual: true},
      {...mutation, primaryType: 'Major', isApobecMutation: true},
      {
        ...mutation, primaryType: 'Accessory', isInsertion: true,
        displayAAs: 'M_AV', insertedNAs: 'GCAGTA'
      },
      {...mutation, isDeletion: true, displayAAs: '-'}
    ]
  }],
  drugResistance: [
    {
      gene: {name: 'PR'},
      drugScores: [
        {
          drug: {name: 'ATV'}, score: 25, level: 3, text: 'Low', SIR: 'I',
          partialScores: [L90M, pair]
        },
        {
          drug: {name: 'DRV'}, score: 0, level: 1, text: 'Susceptible',
          SIR: 'S', partialScores: []
        }
      ],
      commentsByTypes: [
        {commentType: 'Dosage', comments: [
          {boundMutation: {position: 1, text: 'X'}, text: 'dosage comment'}
        ]},
        {commentType: 'Major', comments: [
          {boundMutation: {position: 90, text: 'L90M'}, text: 'about L90M'}
        ]}
      ]
    },
  ]
};

function report(sequences: any[], genes: object[] = allGenes) {
  const [{payload, fileExt}] = xmlResistance({
    allGenes: genes, sequenceAnalysis: sequences,
    currentVersion: {family: 'HIVDB', version: '9.8'},
    config: {geneDisplay: {PR: 'Protease'}}
  } as any);
  expect(fileExt).toBe('.xml');
  const doc = new DOMParser()
    .parseFromString(payload as string, 'application/xml');
  expect(doc.querySelector('parsererror')).toBeNull();
  return doc;
}

const texts = (doc: Document | Element, selector: string) =>
  [...doc.querySelectorAll(selector)].map(node => node.textContent);

describe('XML report of HIV', () => {
  const doc = report([sequence]);

  it('has the genes, also one which was not aligned', () => {
    expect(texts(doc, 'geneData > gene')).toEqual(['Protease', 'IN']);
    expect(texts(doc, 'geneData > present')).toEqual(['true', 'false']);
    expect(texts(doc, 'percentSimilarity')).toEqual(['95.0']);
    expect(texts(doc, 'success')).toEqual(['true']);
    expect(texts(doc, 'errorMessage')).toEqual([]);
  });

  it('has the mutations of each kind', () => {
    expect(texts(doc, 'mutation > type')).toEqual([
      'mutation', 'mutation', 'mutation', 'insertion', 'deletion'
    ]);
    expect(texts(doc, 'mutation > classification'))
      .toEqual(['OTHER', 'NRTI', 'PI_MAJOR', 'PI_MINOR', 'OTHER']);
    expect(texts(doc, 'translatedNA')).toEqual(['M', 'M', 'M', 'M', '-']);
    expect(texts(doc, 'insertionTranslatedNA')).toEqual(['AV']);
    expect(texts(doc, 'insertionNucleicAcid')).toEqual(['GCAGTA']);
    expect(texts(doc, 'atypical')).toHaveLength(1);
    expect(texts(doc, 'mutation > GAHypermutated')).toHaveLength(1);
  });

  it.each([
    ['INSTI', ['INI_MAJOR', 'INI_MINOR']],
    // The schema has no types for the other drug classes
    ['CAI', ['OTHER', 'OTHER']]
  ])('classifies the mutations of %s', (drugClass, expected) => {
    const other = report(
      [{
        ...sequence,
        alignedGeneSequences: [{
          ...sequence.alignedGeneSequences[0],
          mutations: ['Major', 'Accessory'].map(
            primaryType => ({...mutation, primaryType})
          )
        }]
      }],
      [{...allGenes[0], drugClasses: [{name: drugClass, drugs: []}]}]
    );
    expect(texts(other, 'mutation > classification')).toEqual(expected);
  });

  it('has the problems of the gene only', () => {
    expect(texts(doc, 'quality > frameshift > position')).toEqual(['5']);
    expect(texts(doc, 'quality > ambiguous')).toEqual(['11']);
    expect(texts(doc, 'quality > stop')).toEqual(['21']);
    expect(texts(doc, 'GAHypermutatedPositions')).toEqual(['31']);
    expect(texts(doc, 'sequenceQualityCounts > *'))
      .toEqual(['1', '2', '2', '2', '2']);
  });

  it('has the scores', () => {
    expect(texts(doc, 'drugScore > score')).toEqual(['25', '0']);
    // An unknown partial score is left empty
    expect(texts(doc, 'partialScore > score')).toEqual(['25', '']);
    const rows = [...doc.querySelectorAll('scoreTable > scoreRow')].map(
      row => [...row.children].map(cell => cell.getAttribute('value'))
    );
    expect(rows.slice(0, 3)).toEqual([
      ['PI', 'ATV/r', 'DRV/r'], ['Total:', '25', '0'], ['L90M', '25', '0']
    ]);
  });

  it('has the comments except those on the dosage', () => {
    expect(texts(doc, 'comment > commentString')).toEqual(['about L90M']);
  });

  it('explains a sequence without a gene', () => {
    const empty = report([
      {...sequence, availableGenes: [], apobecMutations: []}
    ]);
    expect(texts(empty, 'success')).toEqual(['false']);
    expect(texts(empty, 'errorMessage')[0]).toContain('length = 4');
    expect(texts(empty, 'result > GAHypermutated')).toEqual(['false']);
    expect(texts(empty, 'geneData')).toEqual([]);
  });
});
