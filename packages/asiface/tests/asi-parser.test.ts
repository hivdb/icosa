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

describe('rules', () => {
  it.each([
    '184V',
    'NOT 184V',
    '41L AND 210W AND EXCLUDE 184IV',
    'SELECT ATLEAST 2 FROM (41L, 67N, 210W)',
    'SELECT ATLEAST 2 AND NOTMORETHAN 3 FROM (41L, 67N, 210W, 215FY)'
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
});
