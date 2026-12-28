import {commentsFromASI, updateASIComments} from './asi-parser';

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

function parse(xml) {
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
