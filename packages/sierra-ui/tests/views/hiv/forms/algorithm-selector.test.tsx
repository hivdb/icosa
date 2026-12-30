import React from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

import BigData from '@hivdb/hooks/big-data';
import useAlgorithmSelector from
  '../../../../src/views/hiv/forms/algorithm-selector';

const config = {
  messages: {'multi-algorithm-selection-title': 'Algorithms'},
  algorithmVersions: {
    HIVDB: [['9.0', '2021-02-22', 'HIV1'], ['9.8', '2025-01-05', 'HIV1']],
    ANRS: [['35', '2024-10-01', 'HIV1']],
    Rega: [['10.0', '2017-04-18', 'HIV1']]
  },
  excludeAlgorithmVersions: []
};

let getState: () => Promise<{algorithms: string[]; customAlgorithms: string}>;

function Form({config}: {config: object}) {
  const [element, getSubmitState] = useAlgorithmSelector(config);
  getState = getSubmitState;
  return element;
}

const selected = () => (
  screen.queryAllByTitle('Remove this algorithm').map(
    link => link.parentElement!.firstChild!.textContent
  )
);

const remove = (idx: number) => (
  fireEvent.click(screen.getAllByTitle('Remove this algorithm')[idx])
);

describe('useAlgorithmSelector', () => {
  afterEach(() => vi.useRealTimers());

  it('starts with the latest version of each family', async () => {
    render(<Form config={config} />);
    expect(screen.getByText('Algorithms')).toBeInTheDocument();
    expect(screen.getByText('<multi-algorithm-selection-desc>'))
      .toBeInTheDocument();
    expect(selected()).toEqual(['HIVDB 9.8', 'ANRS 35', 'Rega 10.0']);
    const {algorithms, customAlgorithms} = await getState();
    expect(algorithms).toEqual(['HIVDB_9_8', 'ANRS_35', 'Rega_10_0']);
    expect(await BigData.load(customAlgorithms)).toEqual([]);
  });

  it('adds another version', async () => {
    render(<Form config={config} />);
    fireEvent.keyDown(screen.getByRole('combobox'), {key: 'ArrowDown'});
    fireEvent.click(screen.getByRole('option', {name: /9\.0/}));
    expect(selected()).toContain('HIVDB 9.0');
    expect((await getState()).algorithms).toContain('HIVDB_9_0');
  });

  it('adds the algorithms of files', async () => {
    render(<Form config={config} />);
    const input = document.querySelector('input[name=custom-asi-file]')!;
    fireEvent.change(input, {target: {files: []}});
    fireEvent.change(input, {target: {files: [
      new File(['<ALGORITHM/>'], 'mine.xml', {type: 'application/xml'})
    ]}});
    await waitFor(() => expect(selected()).toContain('mine (local)'));
    const {algorithms, customAlgorithms} = await getState();
    expect(algorithms).toHaveLength(3);
    expect(await BigData.load(customAlgorithms)).toEqual([
      {name: 'mine (local)', xml: '<ALGORITHM/>'}
    ]);
  });

  it('nothing without algorithms to choose from', async () => {
    const {container} = render(<Form config={{messages: {}}} />);
    expect(container).toBeEmptyDOMElement();
    expect((await getState()).algorithms).toEqual([]);
  });

  it('removes algorithms, but keeps two', async () => {
    render(<Form config={config} />);
    remove(0);
    expect(selected()).toEqual(['ANRS 35', 'Rega 10.0']);
    expect((await getState()).algorithms).toEqual(['ANRS_35', 'Rega_10_0']);
    vi.useFakeTimers();
    remove(0);
    const message = 'At least 2 algorithms must be selected!';
    expect(screen.getByText(message)).toBeInTheDocument();
    React.act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByText(message)).toBeNull();
  });
});
