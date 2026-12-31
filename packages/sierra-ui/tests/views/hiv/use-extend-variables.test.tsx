import {act, renderHook, waitFor} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

const {load, location} = vi.hoisted(() => ({
  load: vi.fn(), location: {state: undefined as object | undefined}
}));
vi.mock('found', () => ({useRouter: () => ({match: {location}})}));
vi.mock('@hivdb/hooks/big-data', () => ({default: {load}}));

import useExtendVariables from '../../../src/views/hiv/use-extend-variables';

async function extend(args: Parameters<typeof useExtendVariables>[0]) {
  const {result} = renderHook(() => useExtendVariables(args));
  expect(result.current[1]).toBe(true);
  await waitFor(() => expect(result.current[1]).toBe(false));
  return result.current[0]({});
}

const config = {allGenes: ['PR', 'RT']} as
  Parameters<typeof useExtendVariables>[0]['config'];
const custom = [{name: 'mine', xml: '<ALGORITHM />'}];

describe('useExtendVariables', () => {
  beforeEach(() => {
    location.state = undefined;
    load.mockReset();
  });

  it('adds the genes', async () => {
    expect(await extend({config})).toEqual({includeGenes: ['PR', 'RT']});
  });

  it('works while the configuration is loading', async () => {
    expect(await extend({config: null})).toEqual({includeGenes: undefined});
  });

  it('adds the algorithms of the form', async () => {
    location.state = {
      algorithm: 'HIVDB_9.4', algorithms: ['HIVDB_9.4'],
      customAlgorithms: 'bigdata-key'
    };
    load.mockResolvedValue(custom);
    expect(await extend({config})).toEqual({
      algorithm: 'HIVDB_9.4', algorithms: ['HIVDB_9.4'],
      customAlgorithms: custom, includeGenes: ['PR', 'RT']
    });
    expect(load).toHaveBeenCalledWith('bigdata-key');
  });

  it('has no custom algorithms if they are lost', async () => {
    load.mockResolvedValue(null);
    expect(await extend({
      config, getSubmitState: async () => ({customAlgorithms: 'bigdata-key'})
    })).toEqual({customAlgorithms: [], includeGenes: ['PR', 'RT']});
  });

  it('ignores what is loaded after the page was left', async () => {
    let finish: (value: object) => void = () => undefined;
    const getSubmitState = () => new Promise<object>(resolve => {
      finish = resolve;
    });
    const {result, unmount} = renderHook(
      () => useExtendVariables({config, getSubmitState})
    );
    unmount();
    await act(async () => finish({algorithm: 'HIVDB_9.4'}));
    expect(result.current[1]).toBe(true);
  });
});
