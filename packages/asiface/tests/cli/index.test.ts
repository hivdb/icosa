// @vitest-environment node
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

const ASI = path.join(import.meta.dirname, '../asi.xml');
const RULES = 'rule,ABC Score,TDF Score\n65R,45,50\n184V,30,-10\n';
const COMMENTS =
  'id,gene,drugClass,text,sortTag,conditionType,condition,date\n' +
  'RT184V,RT,NRTI,"M184V, a common mutation",1,MUTATION,184V,2022-01-31\n' +
  'ABCHigh,RT,NRTI,Avoid abacavir,2,DRUGLEVEL,ABC>=4,2022-01-31\n';

class Exit extends Error {}

let dir: string;
let printed: string;

const inDir = (name: string) => path.join(dir, name);
const read = (name: string) => readFileSync(inDir(name), 'utf-8');

/** Run a command. Returns its exit code. */
async function run(command: string, ...args: string[]) {
  let code = 0;
  printed = '';
  vi.stubGlobal('process', Object.assign(Object.create(process), {
    argv: ['node', `/bin/${command}.js`, ...args],
    exit: (exitCode: number) => {
      code = exitCode;
      throw new Exit();
    }
  }));
  const logged = vi.spyOn(console, 'error').mockImplementation(text => {
    printed += `${text}\n`;
  });
  vi.resetModules();
  try {
    await import(`../../src/cli/${command}.ts`);
  }
  catch (error) {
    if (!(error instanceof Exit)) {
      throw error;
    }
  }
  finally {
    logged.mockRestore();
    vi.unstubAllGlobals();
  }
  return code;
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'asiface-'));
});

afterEach(() => rmSync(dir, {recursive: true}));

describe('commands', () => {
  it('extract the rules that were applied', async () => {
    writeFileSync(inDir('rules.csv'), RULES);
    expect(await run(
      'apply-rules', '--drugclass', 'NRTI', '--rule-csv', inDir('rules.csv'),
      '--input-asi', ASI, '--output-asi', inDir('new.xml')
    )).toBe(0);
    expect(read('new.xml')).toMatch(/^<\?xml version="1.0" encoding="UTF-8"/);
    expect(read('new.xml')).toContain('184V => 30');

    // TDF isn't one of the drugs of the class in this algorithm
    expect(await run(
      'extract-rules', '--input-asi', inDir('new.xml'),
      '--drugclass', 'NRTI', '--rule-csv', inDir('extracted.csv')
    )).toBe(0);
    expect(read('extracted.csv').replace(/\r/g, ''))
      .toBe('rule,ABC Score\n65R,45\n184V,30\n');
  });

  it('extract the comments that were applied', async () => {
    writeFileSync(inDir('comments.csv'), COMMENTS);
    expect(await run(
      'apply-comments', '--comment-csv', inDir('comments.csv'),
      '--input-asi', ASI, '--output-asi', inDir('new.xml')
    )).toBe(0);
    expect(await run(
      'extract-comments', '--input-asi', inDir('new.xml'),
      '--comment-csv', inDir('extracted.csv')
    )).toBe(0);
    expect(read('extracted.csv').replace(/\r/g, '')).toBe(COMMENTS);
  });

  it('tell which drug classes there are', async () => {
    expect(await run(
      'extract-rules', '--input-asi', ASI,
      '--drugclass', 'PI', '--rule-csv', inDir('extracted.csv')
    )).toBe(1);
    expect(printed).toContain('Drug class "PI" not found. Available: NRTI');
  });
});

describe('options', () => {
  const USAGE = 'Usage: extract-comments ' +
    '--input-asi <inputAsi> --comment-csv <commentCsv>';

  it.each(['--help', '-h'])('%s prints the help', async flag => {
    expect(await run('extract-comments', '--input-asi', ASI, flag)).toBe(0);
    expect(printed).toContain(USAGE);
    expect(printed).toMatch(/--input-asi +Path to .* \(required\)/);
    expect(printed).toMatch(/--help +Show this help message/);
  });

  it.each([
    [['--output', 'x'], 'Unknown option: --output'],
    [['--input-asi'], 'Missing value for --input-asi'],
    [['--input-asi', ASI], 'Missing required option(s): --comment-csv'],
    [[], 'Missing required option(s): --input-asi, --comment-csv']
  ])('%j are refused', async (args, message) => {
    expect(await run('extract-comments', ...args)).toBe(1);
    expect(printed).toContain(message);
    expect(printed).toContain(USAGE);
  });
});
