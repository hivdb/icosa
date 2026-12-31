import React from 'react';
import {render, renderHook, screen} from '@testing-library/react';

import createRequiredContext from '../src/create-required-context';

const [Provider, useGene] = createRequiredContext<{name: string}>('Gene');

function Gene() {
  return <p>{useGene().name}</p>;
}

describe('createRequiredContext', () => {
  it('returns the value of the nearest provider', () => {
    render(
      <Provider value={{name: 'RT'}}>
        <Provider value={{name: 'PR'}}><Gene /></Provider>
      </Provider>
    );
    expect(screen.queryByText('PR')).not.toBeNull();
  });

  it('throws outside of the provider', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => renderHook(useGene))
      .toThrow('Gene is used outside of its provider');
    log.mockRestore();
  });
});
