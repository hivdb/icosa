import {describe, expect, it} from 'vitest';
import {buildGeneValidator, parseSequenceReads} from '../src/sequence-reads';

describe('sequence-reads', () => {
  it('builds gene validator', () => {
    const validator = buildGeneValidator([{regexp: '^gp41$', gene: 'GP41'}]);
    expect(validator('gp41', 1)).toEqual(['GP41', 1]);
    expect(validator('unknown', 1)).toEqual([null, null]);
  });

  it('parses csv codfreq', () => {
    const validator = (gene: string, pos: number) => [gene, pos] as [string, number];
    const data = 'gene,pos,depth,codon,codonReads\nPR,1,100,AAA,100\n';
    const res = parseSequenceReads('sample', data, validator);
    expect(res.name).toBe('sample');
    expect(res.allReads[0].gene).toBe('PR');
  });

  it('applies the ranges and offsets of the genes', () => {
    // Positions of the whole P gene of HBV are converted to those of RT
    const validator = buildGeneValidator([
      {regexp: '^P$', gene: 'RT', posOffset: -346, range: [347, 690]},
      {regexp: '^rt$', gene: 'RT'}
    ]);
    expect(validator('p', 346)).toEqual([null, null]);
    expect(validator('p', 347)).toEqual(['RT', 1]);
    expect(validator('P', 550)).toEqual(['RT', 204]);
    expect(validator('P', 691)).toEqual([null, null]);
    expect(validator('RT', 204)).toEqual(['RT', 204]);
  });
});

const validator = buildGeneValidator([
  {regexp: '^PR$', gene: 'PR'}, {regexp: '^RT$', gene: 'RT'}
]);
const parse = (rows: (string | number)[][], separator = ',') => (
  parseSequenceReads(
    'sample', rows.map(row => row.join(separator)).join('\n'), validator
  )
);

describe('codon frequency files', () => {
  const HEADER = ['Gene', 'AAPos', 'TotalReads', 'Codon', 'CodonReads'];

  it.each([['CSV', ','], ['TSV', '\t']])(
    'collects the codons of a position: %s', (_, separator) => {
      expect(parse([
        HEADER,
        ['pr', 1, 100, 'cct', 98],
        ['PR', 1, 100, 'CCC', 2],
        ['RT', 184, 50, 'GTG', 50]
      ], separator)).toEqual({
        name: 'sample',
        allReads: [
          {
            gene: 'PR',
            position: 1,
            totalReads: 100,
            allCodonReads: [
              {codon: 'CCT', reads: 98}, {codon: 'CCC', reads: 2}
            ]
          },
          {
            gene: 'RT',
            position: 184,
            totalReads: 50,
            allCodonReads: [{codon: 'GTG', reads: 50}]
          }
        ],
        untranslatedRegions: []
      });
    }
  );

  it('removes the quotes of cells', () => {
    const {allReads} = parse([
      HEADER.map(cell => `"${cell}"`), ['"PR"', ' "1" ', '"9"', '"CCT"', 9]
    ], '\t');
    expect(allReads).toEqual([{
      gene: 'PR',
      position: 1,
      totalReads: 9,
      allCodonReads: [{codon: 'CCT', reads: 9}]
    }]);
  });

  it.each([
    ['too few cells', ['PR', 1, 100, 'CCT']],
    ['no position', ['PR', '-', 100, 'CCT', 9]],
    ['an unknown gene', ['env', 1, 100, 'CCT', 9]],
    ['no total', ['PR', 1, '-', 'CCT', 9]],
    ['a total of zero', ['PR', 1, 0, 'CCT', 9]],
    ['no count', ['PR', 1, 100, 'CCT', '-']],
    ['a count of zero', ['PR', 1, 100, 'CCT', 0]]
  ])('skips rows with %s', (_, row) => {
    expect(parse([HEADER, row]).allReads).toEqual([]);
  });

  it('spreads deletions in files of VirVarSeq over their positions', () => {
    const {allReads} = parse([
      [
        'gene', 'pos', 'depth', 'codon', 'v_count', 'v_name', 'depth_F',
        'v_fwd'
      ],
      ['RT', 67, 100, 'GAC', 90, '', '', ''],
      // counts the deletion at the codon after it, which is 68 and 69 here
      ['RT', 70, 100, 'ACT------', 10, '', '', ''],
      // the gap ends within a codon
      ['RT', 75, 100, '---AAG', 5, '', '', ''],
      ['RT', 75, 100, 'AAA', 95, '', '', '']
    ]);
    expect(allReads.map(({position, allCodonReads}) => [
      position, ...allCodonReads.map(({codon, reads}) => `${codon} ${reads}`)
    ])).toEqual([
      [67, 'GAC 90'], [68, '--- 10'], [69, '--- 10'],
      [75, '--- 5', 'AAA 95']
    ]);
  });

  it('reads the regions that are not translated', () => {
    const {allReads, untranslatedRegions} = parse([
      ['# --- untranslated regions begin ---'],
      ["# 5'UTR 1..265: ATTAAAGG"],
      ['# not a region'],
      ['# --- untranslated regions end ---'],
      HEADER,
      ['PR', 1, 100, 'CCT', 98]
    ]) as any;
    expect(untranslatedRegions).toEqual([
      {name: "5'UTR", refStart: 1, refEnd: 265, consensus: 'ATTAAAGG'}
    ]);
    expect(allReads).toHaveLength(1);
  });
});

describe('AAVF files', () => {
  const parseAAVF = (...rows: (string | number)[][]) => parse([
    ['##fileformat=AAVFv1.0'],
    ['#CHROM', 'GENE', 'POS', 'REF', 'ALT', 'FILTER', 'ALT_FREQ', 'COVERAGE',
      'INFO'],
    ...rows
  ], '\t');

  it('adds up all rows of a position', () => {
    expect(parseAAVF(
      ['hxb2', 'RT', 184, 'M', 'V', 'PASS', 0.3, 1000,
        'RC=atg;AC=gtg,Gta;ACC=200,100;ACF=0.2,0.1'],
      ['hxb2', 'RT', 184, 'M', 'I', 'PASS', 0.05, 1000,
        'RC=ATG;AC=ATA;ACF=0.05'],
      ['hxb2', 'PR', 90, 'L', 'M', 'PASS', 0.015, 200, 'RC=TTG;AC=ATG;X=1']
    )).toEqual({
      name: 'sample',
      allReads: [
        {
          gene: 'RT',
          position: 184,
          totalReads: 1000,
          allCodonReads: [
            {codon: 'GTG', reads: 200},
            {codon: 'GTA', reads: 100},
            {codon: 'ATA', reads: 50},
            // what is left belongs to the reference
            {codon: 'ATG', reads: 650}
          ]
        },
        {
          gene: 'PR',
          position: 90,
          totalReads: 200,
          allCodonReads: [
            {codon: 'ATG', reads: 3}, {codon: 'TTG', reads: 197}
          ]
        }
      ]
    });
  });

  it('does not count the reference unless it is known', () => {
    expect(parseAAVF(
      ['hxb2', 'RT', 1, 'P', 'S', 'PASS', 0.1, 100, 'AC=TCC,TCA;ACC=10']
    ).allReads[0].allCodonReads).toEqual([
      {codon: 'TCC', reads: 10}, {codon: 'TCA', reads: 0}
    ]);
  });

  it('moves a deletion to the next position', () => {
    expect(parseAAVF([
      'hxb2', 'RT', 66, 'KD', 'K', 'PASS', 0.1, 100,
      'RC=AAAGAC;AC=AAA---;ACC=10'
    ]).allReads).toEqual([{
      gene: 'RT',
      position: 67,
      totalReads: 100,
      allCodonReads: [{codon: '---', reads: 10}, {codon: 'GAC', reads: 90}]
    }]);
  });

  it.each([
    ['no position', ['', 'RT', '.', '', '', '', 1, 100, 'AC=GTG']],
    ['an unknown gene', ['', 'env', 1, '', '', '', 1, 100, 'AC=GTG']],
    ['no coverage', ['', 'RT', 1, '', '', '', 1, '.', 'AC=GTG']],
    ['a coverage of zero', ['', 'RT', 1, '', '', '', 1, 0, 'AC=GTG']],
    ['no frequency', ['', 'RT', 1, '', '', '', '.', 100, 'AC=GTG']]
  ])('skips rows with %s', (_, row) => {
    expect(parseAAVF(row).allReads).toEqual([]);
  });

  it.each([
    [['', 'RT', 1, '', '', '', 1, 100]],
    [['', 'RT', 1, '', '', '', 1, 100, 'AC']]
  ])('accepts rows without codons', row => {
    expect(parseAAVF(row).allReads).toMatchObject([
      {gene: 'RT', position: 1, totalReads: 100}
    ]);
  });
});
