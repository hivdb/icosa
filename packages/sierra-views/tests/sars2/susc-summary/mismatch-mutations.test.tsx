import {render, screen} from '@testing-library/react';
import {describe, it, expect} from 'vitest';
import '@testing-library/jest-dom';

import MismatchMutations from '../../../src/sars2/susc-summary/mismatch-mutations';

describe('MismatchMutations', () => {
  const mutation = {
    gene: {name: 'g'},
    reference: 'A',
    position: 1,
    isUnsequenced: false,
    AAs: 'A',
    text: 'A1'
  };

  it('renders variant differences when available', () => {
    const rows = [{
      variant: {name: 'Var'},
      variantMatchingMutations: [mutation],
      variantExtraMutations: [],
      variantMissingMutations: [mutation]
    }];
    render(<MismatchMutations rows={rows} />);
    expect(screen.getByText(/Var/)).toBeInTheDocument();
  });

  it('returns null when no variant rows', () => {
    const rows = [{
      variant: null,
      variantMatchingMutations: [],
      variantExtraMutations: [],
      variantMissingMutations: []
    }];
    const {container} = render(<MismatchMutations rows={rows} />);
    expect(container.firstChild).toBeNull();
  });
});

describe('differences from a variant', () => {
  const mutation = (position: number) => ({
    gene: {name: 'S'}, reference: 'A', position, isUnsequenced: false,
    AAs: 'K', text: `A${position}K`
  });

  it.each([
    [undefined, undefined, 'No difference observed.'],
    [[mutation(1)], [], '1 missing mutation A1K.'],
    [[], [mutation(5), mutation(9)], '2 additional mutations A5K + A9K.'],
    [[mutation(1)], [mutation(5)],
      '1 additional mutation A5K; 1 missing mutation A1K.']
  ])('case %#', (variantExtraMutations, variantMissingMutations, text) => {
    const row: any = {
      variant: {name: 'Beta'}, variantExtraMutations, variantMissingMutations
    };
    const {container} = render(<MismatchMutations rows={[row]} />);
    expect(container.querySelector('li')!.textContent)
      .toBe(`Beta (match ): ${text}`);
  });
});
