import {render, screen} from '@testing-library/react';
import {describe, expect, it} from 'vitest';

import {GeneMutations} from '../../../src/views/hcv/report-sections';

const mutation = (text: string, isDRM: boolean, isUnusual: boolean) => (
  {text, isDRM, isUnusual}
) as Parameters<typeof GeneMutations>[0]['mutations'][number];

describe('GeneMutations', () => {
  it('tells which mutations are known or unusual', () => {
    render(
      <GeneMutations geneName="NS3" mutations={[
        mutation('Q80K', true, false), mutation('V36A', true, true),
        mutation('A1W', false, true), mutation('T2S', false, false)
      ]} />
    );
    expect(screen.getAllByRole('listitem').map(item => item.textContent))
      .toEqual([
        'Q80K (reported resistance mutation)',
        'V36A (reported resistance mutation) (unusual)',
        'A1W (unusual)', 'T2S'
      ]);
  });

  it('tells that there are none', () => {
    render(<GeneMutations geneName="NS3" mutations={[]} />);
    expect(screen.getByText('No mutations reported.')).toBeTruthy();
  });
});
