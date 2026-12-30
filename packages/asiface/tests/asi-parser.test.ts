import {
  commentsFromASI,
  rulesFromASI,
  updateASIComments,
  updateASIRules
} from '../src/visual-editor/asi-parser';

const BASE_ASI = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<ALGORITHM>
  <DEFINITIONS>
    <GENE_DEFINITION>
      <NAME>RT</NAME>
      <DRUGCLASSLIST>NRTI</DRUGCLASSLIST>
    </GENE_DEFINITION>
    <DRUGCLASS>
      <NAME>NRTI</NAME>
      <DRUGLIST>ABC</DRUGLIST>
    </DRUGCLASS>
    <COMMENT_DEFINITIONS/>
  </DEFINITIONS>
  <MUTATION_COMMENTS/>
  <RESULT_COMMENTS/>
</ALGORITHM>`;

const COMMENT = {
  id: 'RT41L',
  gene: 'RT',
  drugClass: 'NRTI',
  text: 'Example comment',
  sortTag: '1',
  conditionType: 'MUTATION',
  condition: '41L',
  date: '2022-01-31'
};

const BREAKOUT = '--><INJECTED xmlns="urn:test"/><!--';

function parse(xml: string) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  expect(doc.getElementsByTagName('parsererror')).toHaveLength(0);
  return doc;
}

describe('updateASIComments', () => {
  it('keeps the format of ordinary metadata unchanged', () => {
    const xml = updateASIComments(BASE_ASI, [COMMENT]);
    expect(xml).toContain('<!--<DATE>2022-01-31</DATE>-->');
    expect(xml).toContain('<!--<DRUGCLASS>NRTI</DRUGCLASS>-->');
    expect(commentsFromASI(xml)).toEqual([COMMENT]);
  });

  it.each(Object.keys(COMMENT).filter(
    // conditionType is only compared with constants, never written
    field => field !== 'conditionType'
  ))('does not let %s add markup to the document', field => {
    const xml = updateASIComments(
      BASE_ASI,
      [{...COMMENT, [field]: BREAKOUT}]
    );
    expect(parse(xml).getElementsByTagName('INJECTED')).toHaveLength(0);
  });

  it.each([
    BREAKOUT,
    '</DATE><X/>',
    'a & b &lt; c',
    '-',
    '--',
    '---',
    '----',
    '--!>'
  ])('round-trips metadata %j', value => {
    const comment = {...COMMENT, date: value, drugClass: value};
    const xml = updateASIComments(BASE_ASI, [comment]);
    parse(xml);
    expect(commentsFromASI(xml)).toEqual([comment]);
  });
});

/** An algorithm with a single drug, which has these rules */
function makeASI(rules: string) {
  return BASE_ASI.replace(
    '</ALGORITHM>',
    `<DRUG><NAME>ABC</NAME><FULLNAME>abacavir</FULLNAME>${rules}</DRUG>
    </ALGORITHM>`
  );
}

describe('comments on drug levels', () => {
  it.each([
    'ABC>=4', 'ABC<=4', 'ABC>4', 'ABC<4', 'ABC=4', 'ABC!=4',
    'ABC>=3 AND ABC<5'
  ])('keeps the condition %s', condition => {
    const comment = {...COMMENT, conditionType: 'DRUGLEVEL', condition};
    const xml = updateASIComments(BASE_ASI, [comment]);
    parse(xml);
    expect(commentsFromASI(xml)).toEqual([comment]);
  });

  it('keeps a comment without condition', () => {
    const comment = {id: 'X', text: 'Text', conditionType: 'DRUGLEVEL'};
    const xml = updateASIComments(BASE_ASI, [comment]);
    expect(commentsFromASI(xml)).toEqual([
      {...comment, sortTag: undefined, condition: '', gene: '', drugClass: ''}
    ]);
  });
});

describe('several comments of a gene', () => {
  it('are saved in one element, which is created if missing', () => {
    const comments = [
      COMMENT, {...COMMENT, id: 'RT65R', condition: '65R'}
    ];
    const xml = updateASIComments(
      BASE_ASI.replace(/<(MUTATION|RESULT)_COMMENTS\/>/g, ''), comments
    );
    expect(parse(xml).getElementsByTagName('GENE')).toHaveLength(1);
    expect(commentsFromASI(xml)).toEqual(comments);
  });
});

describe('rules', () => {
  it.each([
    '184V',
    'NOT 184V',
    '41L AND 210W AND EXCLUDE 184IV',
    'SELECT ATLEAST 2 FROM (41L, 67N, 210W)',
    'SELECT ATLEAST 2 AND NOTMORETHAN 3 FROM (41L, 67N, 210W, 215FY)',
    'SELECT EXACTLY 2 FROM (41L, 67N, 210W)',
    'SELECT NOTMORETHAN 2 FROM (41L, 67N, 210W)',
    'M184V',
    '184 (NOT M)',
    '41L OR 210W',
    '41L AND (210W OR 215FY)'
  ])('keeps the scored condition %s', condition => {
    const asi = makeASI(`<RULE>
      <CONDITION>SCORE FROM (${condition} => 15, 65R => 30)</CONDITION>
    </RULE>`);
    const expected = [{
      drugClass: 'NRTI',
      rules: [
        {rule: condition, 'ABC Score': 15},
        {rule: '65R', 'ABC Score': 30}
      ]
    }];
    expect(rulesFromASI(asi)).toEqual(expected);
    const xml = updateASIRules(asi, 'NRTI', expected[0].rules);
    expect(rulesFromASI(xml)).toEqual(expected);
  });

  it('keeps the names of a drug that has levels', () => {
    const asi = makeASI(`<RULE>
      <CONDITION>184V</CONDITION><ACTIONS><LEVEL>3</LEVEL></ACTIONS>
    </RULE>`);
    const xml = updateASIRules(asi, 'NRTI', [{rule: '65R', 'ABC Level': '2'}]);
    expect(xml).toContain('<FULLNAME>abacavir</FULLNAME>');
    expect(rulesFromASI(xml)).toEqual([
      {drugClass: 'NRTI', rules: [{rule: '65R', 'ABC Level': '2'}]}
    ]);
  });

  it('only counts the highest of the scores of one position', () => {
    const rules = [
      {rule: '184V', 'ABC Score': 15},
      {rule: '184I', 'ABC Score': 10},
      {rule: '184T', 'ABC Score': 5},
      {rule: '65R', 'ABC Score': -2.5},
      // no score of this drug
      {rule: '70E', 'ABC Score': ''}
    ];
    const xml = updateASIRules(makeASI(''), 'NRTI', rules);
    expect(xml).toContain('MAX(184V => 15, 184I => 10, 184T => 5)');
    expect(xml).toContain('<USE_GLOBALRANGE');
    expect(rulesFromASI(xml)).toEqual([
      {drugClass: 'NRTI', rules: rules.slice(0, 4)}
    ]);
  });

  it('replaces the levels of a drug with scores', () => {
    const level = (condition: string) => `<RULE>
      <CONDITION>${condition}</CONDITION><ACTIONS><LEVEL>3</LEVEL></ACTIONS>
    </RULE>`;
    const rules = [{rule: '65R', 'ABC Score': 30}];
    const xml = updateASIRules(
      makeASI(level('184V') + level('70E')), 'NRTI', rules
    );
    expect(rulesFromASI(xml)).toEqual([{drugClass: 'NRTI', rules}]);
  });

  it('leaves out a level that is empty', () => {
    const xml = updateASIRules(makeASI(''), 'NRTI', [
      {rule: '65R', 'ABC Level': '2'}, {rule: '70E', 'ABC Level': ''}
    ]);
    expect(rulesFromASI(xml)).toEqual([
      {drugClass: 'NRTI', rules: [{rule: '65R', 'ABC Level': '2'}]}
    ]);
  });

  it('adds and removes drugs', () => {
    const asi = makeASI('').replace('ABC</DRUGLIST>', 'ABC,TDF</DRUGLIST>');
    const rules = [{rule: '65R', 'TDF Score': 50}];
    const xml = updateASIRules(asi, 'NRTI', rules);
    expect(xml).not.toContain('abacavir');
    expect(rulesFromASI(xml)).toEqual([{drugClass: 'NRTI', rules}]);
  });

  it('ignores a drug without class', () => {
    const asi = makeASI('').replace('<NAME>ABC</NAME>', '<NAME>XYZ</NAME>');
    expect(rulesFromASI(asi)).toEqual([]);
  });

  it('tells what is missing', () => {
    const asi = makeASI('').replace('<NAME>ABC</NAME>', '');
    expect(() => rulesFromASI(asi)).toThrow('Element NAME is missing in DRUG');
  });
});
