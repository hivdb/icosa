import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

const {onDownload} = vi.hoisted(() => ({onDownload: vi.fn()}));

vi.mock('found', () => ({
  Link: (props: any) => <a href={props.to}>{props.children}</a>,
  withRouter: (component: any) => component
}));
vi.mock('../../src/report/download-codfreqs', () => ({
  default: () => ({onDownload})
}));
vi.mock('../../src/report/codon-coverage', async () => ({
  ...await vi.importActual<any>('../../src/report/codon-coverage'),
  default: () => <div>coverage chart</div>
}));
vi.mock('@hivdb/ui/dropdown', () => ({
  default: ({value, options, onChange}: any) => (
    <select
     value={value?.value ?? ''}
     onChange={e => onChange(
       options.find((option: any) => option.value === e.target.value)
     )}>
      <option value="">...</option>
      {options.map(({value, label}: any) => (
        <option key={value} value={value}>{label}</option>
      ))}
    </select>
  )
}));

import ConfigContext from '../../src/config-context';
import SeqReadsSummaryWrapper, {
  SeqReadsSummary
} from '../../src/report/seqreads-summary';

const push = vi.fn();

const config = {
  geneDisplay: {PR: 'Protease', RT: 'Reverse transcriptase'},
  sdrmButton: true,
  showCodonCov: false,
  showMutationsInSummary: true
};

const geneReads = {
  firstAA: 1, lastAA: 99, numPositions: 98, allPositionCodonReads: []
};

const result = {
  subtypes: [],
  minPrevalence: 0.05,
  minPositionReads: 1000,
  internalJsonCodonReadsCoverage: '[]',
  availableGenes: [{name: 'PR'}, {name: 'RT'}],
  readDepthStats: {median: 12345},
  allGeneSequenceReads: [
    {
      ...geneReads, gene: {name: 'PR'}, sdrms: [{text: 'V82A'}, {text: 'L90M'}],
      mutations: [
        {text: 'V82A', isUnsequenced: false},
        {text: 'X99X', isUnsequenced: true}
      ]
    },
    {...geneReads, gene: {name: 'RT'}, sdrms: [], mutations: []}
  ]
};

const props: any = {
  config, genes: [], router: {push}, sequenceReadsResult: result,
  match: {location: {pathname: '/reads', query: {name: 'a'}}}
};

describe('SeqReadsSummary', () => {
  beforeEach(() => {
    push.mockClear();
    onDownload.mockClear();
  });

  it('shows the genes, their mutations and the thresholds', () => {
    const {container} = render(<SeqReadsSummary {...props} />);
    const text = container.textContent;
    expect(text).toContain('Sequence includes Protease gene:');
    expect(text).toContain('98 codon positions (1 … 99)');
    expect(text).toContain('Protease mutations:V82A');
    expect(text).not.toContain('X99X');
    expect(text).toContain('Reverse transcriptase mutations:None');
    expect(text).toContain((12345).toLocaleString());
    const values = screen.getAllByRole('combobox')
      .map(select => (select as HTMLSelectElement).value);
    expect(values).toEqual(['1000', '0.05']);
  });

  it('shows the SDRMs and the coverage on demand', () => {
    const {container} = render(<SeqReadsSummary {...props} />);
    expect(container.textContent).not.toContain('PR SDRMs:');
    fireEvent.click(screen.getByText('SDRMs'));
    expect(container.textContent).toContain('PR SDRMs:V82A, L90M');
    expect(container.textContent).toContain('RT SDRMs:None');
    expect(screen.queryByText('coverage chart')).toBeNull();
    fireEvent.click(screen.getByText('Read Coverage'));
    expect(screen.getByText('coverage chart')).toBeTruthy();
    fireEvent.click(screen.getByText('Read Coverage'));
    expect(screen.queryByText('coverage chart')).toBeNull();
    fireEvent.click(screen.getByText('Download CodFreqs'));
    expect(onDownload).toHaveBeenCalledOnce();
  });

  it('shows all of it when printed', () => {
    render(<SeqReadsSummary {...props} output="printable" />);
    expect(screen.getByText('PR SDRMs:')).toBeTruthy();
    expect(screen.getByText('coverage chart')).toBeTruthy();
  });

  it('puts the thresholds into the address', () => {
    render(<SeqReadsSummary {...props} />);
    const [depth, cutoff] = screen.getAllByRole('combobox');
    fireEvent.change(depth, {target: {value: '5000'}});
    expect(push).toHaveBeenLastCalledWith({
      pathname: '/reads', query: expect.objectContaining({name: 'a', rd: '5000'})
    });
    fireEvent.change(cutoff, {target: {value: '0.1'}});
    expect(push).toHaveBeenLastCalledWith({
      pathname: '/reads',
      query: expect.objectContaining({name: 'a', cutoff: '0.1'})
    });
  });

  it('works without a query, and with thresholds that are no option', () => {
    render(
      <SeqReadsSummary
       {...props} match={{location: {pathname: '/reads'}}}
       sequenceReadsResult={{
         ...result, minPrevalence: 0.03, minPositionReads: 7
       }} />
    );
    const [depth, cutoff] = screen.getAllByRole('combobox');
    expect([depth, cutoff].map(s => (s as HTMLSelectElement).value))
      .toEqual(['', '']);
    fireEvent.change(depth, {target: {value: '100'}});
    expect(push).toHaveBeenLastCalledWith(
      {pathname: '/reads', query: {rd: '100'}}
    );
    fireEvent.change(cutoff, {target: {value: '0.01'}});
    expect(push).toHaveBeenLastCalledWith(
      {pathname: '/reads', query: {cutoff: '0.01'}}
    );
  });

  it('takes the config from the context', async () => {
    render(
      <ConfigContext.Provider value={{
        ...config, sdrmButton: false, showMutationsInSummary: false
      } as any}>
        <SeqReadsSummaryWrapper
         {...props}
         sequenceReadsResult={{...result, availableGenes: []}} />
      </ConfigContext.Provider>
    );
    const button = await screen.findByText('Read Coverage');
    expect(button.closest('button')).toHaveProperty('disabled', true);
    expect(screen.queryByText('SDRMs')).toBeNull();
    expect(screen.queryByText('Protease mutations:')).toBeNull();
  });
});
