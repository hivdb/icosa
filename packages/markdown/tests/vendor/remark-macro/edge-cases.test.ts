import {describe, expect, it} from 'vitest';
import {unified} from 'unified';
import {VFile} from 'vfile';
import remarkParse from 'remark-parse';
import RemarkMacro from '../../../src/vendor/remark-macro';

function setup() {
  const calls: [string, Record<string, string>][] = [];
  const macro = RemarkMacro();
  macro
    .addMacro('box', (body, props) => {
      calls.push([body, props]);
      return {type: 'Box'};
    })
    .addMacro('drop', () => null)
    .addMacro('bad', (_body, _props, {badNode}) => badNode('Not good'));
  const processor = unified().use(remarkParse).use(macro.transformer);
  /** Types of the nodes that are left, without what the file is like */
  const run = (md: string, value = md) => {
    const file = new VFile({value});
    const tree = processor.runSync(processor.parse(md), file as any) as any;
    return {file, types: tree.children.map((node: any) => node.type)};
  };
  return {calls, macro, run};
}

describe('remark-macro', () => {
  it('passes the arguments and the body, which may have paragraphs', () => {
    const {calls, run} = setup();
    const md = '[box a="1" , b=two]\none\n\ntwo\n[/box]\n\nafter';
    expect(run(md).types).toEqual(['Box', 'paragraph']);
    expect(calls).toEqual([['one\n\ntwo', {a: '1', b: 'two'}]]);
  });

  it('removes a macro without a node, and only that', () => {
    const {run} = setup();
    expect(run('before\n\n[drop]\nx\n\ny\n[/drop]\n\n# after').types)
      .toEqual(['paragraph', 'heading']);
  });

  it('leaves an unknown macro alone', () => {
    const {calls, run} = setup();
    expect(run('[unknown]\nx\n[/unknown]').types).toEqual(['paragraph']);
    expect(run('[!]').types).toEqual(['paragraph']);
    expect(calls).toEqual([]);
  });

  it('reports a bad node as a syntax error by default', () => {
    const {file} = setup().run('[bad]\n[/bad]');
    expect(file.messages).toHaveLength(1);
    expect(file.messages[0]).toMatchObject({
      reason: 'Not good', ruleId: 'syntax-error', fatal: true
    });
  });

  it('takes the text from the tree if there is no file', () => {
    const {calls, run} = setup();
    run('[box]\none *two*\n[/box]', '');
    // Without the original text the formatting is lost
    expect(calls).toEqual([['one \ntwo\n', {}]]);
  });

  it('refuses a macro twice, and what is not a function', () => {
    const {macro} = setup();
    expect(() => macro.addMacro('box', () => null))
      .toThrow('Cannot redefine the macro box');
    expect(() => macro.addMacro('other', 'x' as any))
      .toThrow('2nd argument to be a function');
  });
});
