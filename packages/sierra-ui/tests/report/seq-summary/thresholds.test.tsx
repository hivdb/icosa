import type {ComponentType} from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

const {router, match} = vi.hoisted(() => ({
  router: {push: vi.fn()},
  match: {location: {} as {pathname: string; query?: Record<string, string>}}
}));

vi.mock('found', () => ({useRouter: () => ({match, router})}));
vi.mock('@hivdb/ui/select', () => ({
  default: ({value, options, onChange}: any) => (
    <>
      <output>{value?.label ?? '...'}</output>
      {options.map((option: any) => (
        <button key={option.value} onClick={() => onChange(option)}>
          {option.label}
        </button>
      ))}
      <button onClick={() => onChange(null)}>clear</button>
    </>
  )
}));

import MaxMixtureRate from '../../../src/report/seq-summary/max-mixture-rate';
import MinCodonReads from '../../../src/report/seq-summary/min-codon-reads';
import MinPositionReads
  from '../../../src/report/seq-summary/min-position-reads';
import MinPrevalence from '../../../src/report/seq-summary/min-prevalence';

const options = [
  {label: 'low', value: 1}, {label: 'middle', value: 2},
  {label: 'high', value: 3}
];

const cases: [
  string, ComponentType<any>, string, string, number | null | undefined
][] = [
  // [name, component, option of the config, parameter of the URL, not set]
  ['maxMixtureRate', MaxMixtureRate, 'seqReadsMaxMixtureRate', 'mixrate',
    undefined],
  ['minCodonReads', MinCodonReads, 'seqReadsMinCodonReadsOptions', 'cdreads',
    null],
  ['minPositionReads', MinPositionReads, 'seqReadsMinPositionReadsOptions',
    'posreads', null],
  ['minPrevalence', MinPrevalence, 'seqReadsMinPrevalenceOptions', 'cutoff',
    undefined]
];

describe.each(cases)('threshold %s', (name, Component, option, param, unset) => {
  const config = {
    messages: {}, seqReadsDefaultParams: {[name]: 2}, [option]: options
  };

  function show(value?: number | null) {
    render(<dl><Component config={config} {...{[name]: value}} /></dl>);
    return screen.getByRole('status').textContent;
  }

  beforeEach(() => {
    router.push.mockClear();
    match.location = {pathname: '/report', query: {}};
  });

  it('shows the threshold of the report', () => {
    match.location.query = {[param]: '1'};
    expect(show(3)).toBe('high');
  });

  it('shows a placeholder if it is no option', () => {
    expect(show(99)).toBe('...');
  });

  it('takes it from the URL, or else the default', () => {
    match.location.query = {[param]: '1'};
    expect(show(unset)).toBe('low');
  });

  it.each([[{}], [{[param]: 'x'}]])('uses the default for %j', query => {
    match.location.query = query as Record<string, string>;
    expect(show(unset)).toBe('middle');
  });

  it('puts the selected one into the URL', () => {
    match.location.query = {name: 'a'};
    show(2);
    fireEvent.click(screen.getByText('high'));
    expect(router.push).toHaveBeenLastCalledWith(
      {pathname: '/report', query: {name: 'a', [param]: '3'}}
    );
  });

  it('works for a URL without a query', () => {
    match.location = {pathname: '/report'};
    // Without a value it would read the query
    show(2);
    fireEvent.click(screen.getByText('low'));
    expect(router.push).toHaveBeenLastCalledWith(
      {pathname: '/report', query: {[param]: '1'}}
    );
  });

  it('ignores an empty selection', () => {
    show(2);
    fireEvent.click(screen.getByText('clear'));
    expect(router.push).not.toHaveBeenCalled();
  });
});
