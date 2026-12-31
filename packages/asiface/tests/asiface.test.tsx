import {readFileSync} from 'node:fs';
import path from 'node:path';

import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {createFarceRouter, createRender, makeRouteConfig, Route, resolver} from 'found';
import {MemoryProtocol, queryMiddleware} from 'farce';

import ASIFace from '../src/asiface';
import JSONExtender from '../src/json-extender';
import {normDate} from '../src/visual-editor/comments-editor';

vi.mock('@monaco-editor/react', () => ({
  default: ({value, onChange}: {
    value?: string, onChange: (value: string | undefined) => void
  }) => <>
    <pre data-testid="xml">{value}</pre>
    <button onClick={() => onChange(undefined)}>Delete all</button>
  </>
}));

const saved = vi.hoisted(() => [] as [string, string, string][]);
vi.mock('@hivdb/files/download', () => ({
  makeDownload: (...args: [string, string, string]) => saved.push(args)
}));

const OLD_ASI = readFileSync(path.join(import.meta.dirname, 'asi.xml'), 'utf-8');
const FILES: Record<string, string> = {
  'https://example.org/old.xml': OLD_ASI,
  'https://example.org/new.xml': OLD_ASI.replace('184V => 15', '184V => 60'),
  'https://example.org/patterns.csv':
    'gene,drug_class,pattern,count\n' +
    'RT,NRTI,M184V,100\nRT,NRTI,K65R,80\nRT,NRTI,K70E,10'
};

const config = {
  preloads: [
    {family: 'Test', version: '2', date: '2022-01-01', url: 'https://example.org/new.xml'},
    {family: 'Test', version: '1', date: '2021-01-01', url: 'https://example.org/old.xml'}
  ],
  defaultPatternsURL: 'https://example.org/patterns.csv'
};

function renderEditor() {
  const Router = createFarceRouter({
    historyProtocol: new MemoryProtocol('/'),
    historyMiddlewares: [queryMiddleware],
    routeConfig: makeRouteConfig(
      <Route path="/" render={() => <ASIFace config={config} />} />
    ),
    render: createRender({})
  });
  return render(<Router resolver={resolver} />);
}

async function renderLoadedEditor() {
  const {container} = renderEditor();
  await waitFor(() => (
    expect(screen.getByTestId('xml')).toHaveTextContent('ALGORITHM')
  ));
  await screen.findByText(/^3 pattern/);
  return container;
}

function upload(input: string, name: string, type: string, content: string) {
  const files = [new File([content], name, {type})];
  const element = document.querySelector(`input[name="${input}"]`)!;
  fireEvent.change(element, {target: {files}});
}

function choose(selectIndex: number, option: string) {
  fireEvent.keyDown(
    screen.getAllByRole('combobox')[selectIndex], {key: 'ArrowDown'}
  );
  fireEvent.click(screen.getByRole('option', {name: option}));
}

async function compare() {
  await waitFor(() => {
    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(screen.getByRole('table')).toBeInTheDocument();
  });
}

const firstRows = () => (
  screen.getAllByRole('row').slice(2).map(row => row.textContent)
);

describe('ASIFace', () => {
  beforeEach(() => {
    saved.length = 0;
    window.localStorage.clear();
    vi.stubGlobal('fetch', async (url: string) => new Response(FILES[url]));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('loads the first algorithm and compares it with another', async () => {
    renderEditor();
    await waitFor(() => (
      expect(screen.getByTestId('xml')).toHaveTextContent('184V => 60')
    ));
    expect(screen.getByText(/patterns were loaded/)).toHaveTextContent('3');

    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(screen.getByText('Old ASI XML is empty')).toBeInTheDocument();

    const [, oldAsiInput] = screen.getAllByRole('combobox');
    fireEvent.keyDown(oldAsiInput, {key: 'ArrowDown'});
    fireEvent.click(await screen.findByText('Test 1 (2021-01-01)'));
    await waitFor(() => {
      fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
      expect(screen.getByRole('table')).toBeInTheDocument();
    });
    const rows = screen.getAllByRole('row').slice(2);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent(/M184V.*100.*15 => 60/);
  });

  it('lists the comments and rules on the spreadsheets tab', async () => {
    renderEditor();
    await waitFor(() => (
      expect(screen.getByTestId('xml')).toHaveTextContent('ALGORITHM')
    ));
    fireEvent.click(screen.getByRole('tab', {name: 'Spreadsheets'}));
    expect(screen.getByRole('heading', {name: 'Editing new.xml'}))
      .toBeInTheDocument();
    expect(screen.getByText('NRTI Rules:')).toBeInTheDocument();
  });

  it('edits the algorithm with CSV files', async () => {
    await renderLoadedEditor();
    fireEvent.click(screen.getByRole('tab', {name: 'Spreadsheets'}));

    upload('rules-input', 'rules.csv', 'text/csv', 'rule,ABC Score\n70E,20\n');
    const comments =
      'id,gene,drugClass,text,sortTag,conditionType,condition,date\n' +
      ',RT,NRTI,Text,1,MUTATION,70E,1/31/22\n';
    await waitFor(() => {
      saved.length = 0;
      fireEvent.click(screen.getAllByRole('button', {name: 'Download'})[1]);
      expect(saved).toEqual([
        ['new-NRTI-rules.csv', 'text/csv', 'rule,ABC Score\n70E,20']
      ]);
    });

    upload('comments-input', 'comments.csv', 'text/csv', comments);
    await waitFor(() => {
      saved.length = 0;
      fireEvent.click(screen.getAllByRole('button', {name: 'Download'})[0]);
      expect(saved[0][2]).toContain('2022-01-31');
    });

    // other files are ignored
    upload('comments-input', 'image.png', 'image/png', 'x');
    upload('rules-input', 'image.png', 'image/png', 'x');

    fireEvent.click(screen.getByRole('button', {name: 'Save XML'}));
    const [name, type, xml] = saved.at(-1)!;
    expect([name, type]).toEqual(['new.xml', 'application/xml']);
    expect(xml).toContain('70E => 20');
    expect(xml).toContain('<TEXT><![CDATA[Text]]></TEXT>');
  });

  it('lists what is wrong in the comments', async () => {
    await renderLoadedEditor();
    fireEvent.click(screen.getByRole('tab', {name: 'Spreadsheets'}));
    upload(
      'comments-input', 'comments.csv', 'text/csv',
      'id,gene,drugClass,text,sortTag,conditionType,condition,date\n' +
      'A,RT,NRTI,Text,1,MUTATION,70E,2022-01-31\n' +
      'B,,NRTI,,1,WRONG,,\n' +
      'C,RT,NRTI,Text,1,,70E,2022-01-31\n'
    );
    // conditions of a wrong type are not saved
    expect(await screen.findByText(/^Row 3:/)).toHaveTextContent(
      "Row 3: column 'gene' is empty; column 'condition' is empty; " +
      "column 'text' is empty; column 'conditionType' is empty; " +
      "column 'date' is empty"
    );
    expect(screen.getByText(/^Row 4:/)).toBeInTheDocument();
    expect(screen.queryByText(/^Row 2:/)).toBeNull();
  });

  it('opens a file', async () => {
    await renderLoadedEditor();
    upload('asi-custom', 'my.xml', 'text/xml', OLD_ASI);
    await waitFor(() => (
      expect(screen.getByTestId('xml')).toHaveTextContent('184V => 15')
    ));
    fireEvent.click(screen.getByRole('button', {name: 'Save XML'}));
    expect(saved).toEqual([['my.xml', 'application/xml', OLD_ASI]]);

    choose(0, 'Test 2 (2022-01-01)');
    await waitFor(() => (
      expect(screen.getByTestId('xml')).toHaveTextContent('184V => 60')
    ));
    fireEvent.click(screen.getByRole('button', {name: 'Delete all'}));
    expect(screen.queryByRole('button', {name: 'Save XML'})).toBeNull();
    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(screen.getByText('ASI XML is empty')).toBeInTheDocument();
  });

  it('keeps the algorithm only with "Auto save"', async () => {
    await renderLoadedEditor();
    const checkbox = screen.getByRole('checkbox', {name: 'Auto save'});
    expect(checkbox).toBeChecked();
    fireEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
  });

  it('compares scores, SIR and levels', async () => {
    await renderLoadedEditor();
    choose(1, 'Test 1 (2021-01-01)');
    await compare();
    expect(firstRows()).toEqual(['M184V10015 => 60']);

    fireEvent.click(screen.getByRole('radio', {name: 'SIR'}));
    expect(firstRows()).toEqual(['M184V100I => R']);
    fireEvent.click(screen.getByRole('radio', {name: 'level'}));
    expect(firstRows()).toEqual(['M184V1003 => 5']);

    fireEvent.click(screen.getByRole('checkbox', {name: /only patterns/}));
    expect(firstRows()).toEqual(['M184V1003 => 5', 'K65R804']);
    fireEvent.click(screen.getByRole('radio', {name: 'score'}));
    expect(firstRows()).toEqual(['M184V10015 => 60', 'K65R8045']);

    // rarer patterns
    fireEvent.change(screen.getByRole('spinbutton'), {target: {value: '5'}});
    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(firstRows()).toHaveLength(3);

    choose(1, 'Clear');
    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(screen.getByText('Old ASI XML is empty')).toBeInTheDocument();
  });

  it('shows the error of an invalid algorithm', async () => {
    await renderLoadedEditor();
    upload('asi-custom', 'my.xml', 'text/xml', '<ALGORITHM>');
    choose(1, 'Test 1 (2021-01-01)');
    await waitFor(() => {
      expect(screen.getByTestId('xml')).toHaveTextContent(/^<ALGORITHM>$/);
    });
    // the other algorithm is loaded in the background
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    fireEvent.click(screen.getByRole('button', {name: 'Compare'}));
    expect(document.querySelector('[class*="evaluator-error"]'))
      .toHaveTextContent(/^\(New ASI\)/);
  });

  it('replaces the patterns', async () => {
    await renderLoadedEditor();
    upload(
      'patterns-input', 'p.csv', 'text/csv',
      'gene,drugClass,pattern,count\nRT,NRTI,"M41L, T69_",70\n'
    );
    await screen.findByText(/^1 pattern/);
    upload('patterns-input', 'p.png', 'image/png', 'x');
    fireEvent.click(screen.getByRole('button', {name: 'Download'}));
    expect(saved).toEqual([[
      'patterns.csv', 'text/csv',
      'gene,drugClass,pattern,count\nRT,NRTI,M41L+T69i,70'
    ]]);
  });

  it('resizes its parts', async () => {
    const container = await renderLoadedEditor();
    const grid = container.querySelector<HTMLElement>('[style*="--height"]')!;
    Object.defineProperties(grid, {
      offsetWidth: {value: 1000}, offsetLeft: {value: 100}
    });
    const pcnt = () => grid.style.getPropertyValue('--horizontal-pcnt');
    const bar = container.querySelector('[data-name="col-divider"]')!;
    fireEvent.mouseMove(window, {clientX: 350});
    expect(pcnt()).toBe('61.8%');
    fireEvent.mouseDown(bar);
    fireEvent.mouseMove(window, {clientX: 350});
    await waitFor(() => expect(pcnt()).toBe('25%'));
    fireEvent.mouseMove(window, {clientX: 5000});
    await waitFor(() => expect(pcnt()).toBe('100%'));
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, {clientX: 600});
    expect(pcnt()).toBe('100%');
  });

  it('tells what can not be used', async () => {
    const alert = vi.spyOn(window, 'alert').mockReturnValue();
    await renderLoadedEditor();
    fireEvent.click(screen.getByRole('tab', {name: 'Spreadsheets'}));
    // the type which Windows gives CSV files
    const csv = 'application/vnd.ms-excel';
    upload('rules-input', 'rules.csv', csv, 'rule,ABC Score\n70E AND,20\n');
    await waitFor(() => expect(alert).toHaveBeenLastCalledWith(
      'Unable to use rules.csv: Incomplete rule: "70E AND"'
    ));
    upload('rules-input', 'rules.csv', csv, 'rule,ABC Score\n');
    await waitFor(() => expect(alert).toHaveBeenLastCalledWith(
      'Unable to use rules.csv: There are no rules'
    ));
    upload(
      'comments-input', 'c.csv', csv,
      'id,gene,text,conditionType,condition\nA,RT,Text,DRUGLEVEL,ABC\n'
    );
    await waitFor(() => expect(alert).toHaveBeenLastCalledWith(
      'Unable to use c.csv: Invalid condition of comment A: "ABC"'
    ));
    alert.mockRestore();
  });

  it('shows what is wrong with the algorithm on the spreadsheets tab', async () => {
    await renderLoadedEditor();
    upload('asi-custom', 'my.xml', 'text/xml', OLD_ASI.replace('184V =>', '='));
    await waitFor(() => (
      expect(screen.getByTestId('xml')).not.toHaveTextContent('184V')
    ));
    fireEvent.click(screen.getByRole('tab', {name: 'Spreadsheets'}));
    expect(screen.getByText(/^Unable to read my.xml: /)).toBeInTheDocument();
  });

  it('does not take an error page for a file', async () => {
    const alert = vi.spyOn(window, 'alert').mockReturnValue();
    vi.stubGlobal('fetch', async () => new Response('<html>', {status: 404}));
    renderEditor();
    await waitFor(() => expect(alert).toHaveBeenCalledTimes(2));
    expect(screen.getByTestId('xml')).toBeEmptyDOMElement();
    choose(1, 'Test 1 (2021-01-01)');
    expect(await screen.findByText(
      '(Original ASI) Unable to load https://example.org/old.xml (HTTP 404)'
    )).toBeInTheDocument();
    alert.mockRestore();
  });

  it('counts all patterns when the limit is deleted', async () => {
    await renderLoadedEditor();
    fireEvent.change(screen.getByRole('spinbutton'), {target: {value: ''}});
    expect(screen.getByText(/Therefore, 0 patterns/)).toBeInTheDocument();
  });

  describe('JSONExtender', () => {
    const PATTERNS = [
      {gene: 'RT', drug_class: 'NRTI', pattern: 'K65R + M184V', count: 5},
      {gene: 'RT', drug_class: 'NNRTI', pattern: 'K103N', count: 7}
    ];

    it('adds the scores to the patterns of a file', async () => {
      render(<JSONExtender config={config} />);
      expect(screen.getByText('Error: ASI XML is empty')).toBeInTheDocument();
      const button = screen.getByRole('button', {name: 'Extend JSON'});
      expect(await screen.findByText(/Test 1 \(2021-01-01\)/))
        .toBeInTheDocument();
      expect(button).toBeDisabled();

      upload('patterns-json', 'x.png', 'image/png', 'x');
      upload(
        'patterns-json', 'p.json', 'application/json', JSON.stringify(PATTERNS)
      );
      await waitFor(() => expect(button).toBeEnabled());
      fireEvent.click(button);
      const [[name, type, json]] = saved;
      expect([name, type]).toEqual(['p.json', 'application/json']);
      // the algorithm has no NNRTIs
      expect(JSON.parse(json)).toEqual([{...PATTERNS[0], ABC: 45 + 60}]);
    });

    it('shows the error of an invalid algorithm', async () => {
      render(<JSONExtender config={config} />);
      upload('asi-custom', 'my.xml', 'text/xml', '<ALGORITHM>');
      await waitFor(() => {
        expect(screen.getByText(/^Error: (?!ASI XML is empty)/))
          .toBeInTheDocument();
      });
    });
  });
});

describe('normDate', () => {
  it.each([
    ['1/31/22', '2022-01-31'],
    ['12/5/21', '2021-12-05'],
    ['10/10/20', '2020-10-10'],
    ['3/20/19', '2019-03-20'],
    ['2022-01-31', '2022-01-31']
  ])('turns %s into %s', (date, expected) => {
    expect(normDate(date)).toBe(expected);
  });
});
