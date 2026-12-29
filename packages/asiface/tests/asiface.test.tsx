import {readFileSync} from 'node:fs';
import path from 'node:path';

import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {createFarceRouter, createRender, makeRouteConfig, Route, resolver} from 'found';
import {MemoryProtocol, queryMiddleware} from 'farce';

import ASIFace from '../src/asiface';
import {normDate} from '../src/visual-editor/comments-editor';

vi.mock('@monaco-editor/react', () => ({
  default: ({value}: {value?: string}) => <pre data-testid="xml">{value}</pre>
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
  render(<Router resolver={resolver} />);
}

describe('ASIFace', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.stubGlobal('fetch', async (url: string) => new Response(FILES[url]));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('loads the first algorithm and compares it with another', async () => {
    renderEditor();
    await waitFor(() => (
      expect(screen.getByTestId('xml')).toHaveTextContent('184V => 60')
    ));
    expect(screen.getByText(/pattern were loaded/)).toHaveTextContent('3');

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
