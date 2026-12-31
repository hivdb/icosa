import React from 'react';
import {render, screen, fireEvent} from '@testing-library/react';
import {vi} from 'vitest';

vi.mock('@hivdb/ui/link', () => ({
  __esModule: true,
  default: ({linkStyle: _ls, ...props}: any) => <a {...props}>{props.children}</a>
}));
vi.mock('@hivdb/ui/link/index', () => ({
  __esModule: true,
  default: ({linkStyle: _ls, ...props}: any) => <a {...props}>{props.children}</a>
}));
vi.mock('@hivdb/ui/link/external', () => ({
  __esModule: true,
  default: ({linkStyle: _ls, ...props}: any) => <a {...props}>{props.children}</a>
}));
vi.mock('../../../../src/components/link/external/index', () => ({
  __esModule: true,
  default: ({linkStyle: _ls, ...props}: any) => <a {...props}>{props.children}</a>
}));

import SubtypeRow from '../../src/report/subtype-row';

const best = {display: 'B', referenceAccession: 'V1'};
const subtypes = [
  {
    displayWithoutDistance: 'B',
    subtype: {displayName: 'B'},
    distancePcnt: '0.1%',
    referenceAccession: 'V1',
    referenceCountry: 'USA',
    referenceYear: 2000
  }
];

describe('SubtypeRow', () => {
  test('toggles subtype details', () => {
    render(
      <dl>
        <SubtypeRow bestMatchingSubtype={best} subtypes={subtypes} />
      </dl>
    );
    expect(screen.queryByText(/best match/)).toBeNull();
    const toggle = screen.getByTitle('Show subtype details');
    fireEvent.click(toggle);
    expect(screen.getByText(/best match/)).not.toBeNull();
  });

  test('names the parent of a subtype and marks only the best match', () => {
    render(
      <dl>
        <SubtypeRow bestMatchingSubtype={best} subtypes={[
          subtypes[0],
          {...subtypes[0], displayWithoutDistance: 'A6', subtype: {displayName: 'A'}, referenceAccession: 'V2'}
        ]} />
      </dl>
    );
    fireEvent.click(screen.getByRole('link', {name: /Show subtype details/}));
    expect(screen.getAllByRole('listitem').map(({textContent}) => textContent)).toEqual([
      'V1: USA (2000); B (0.1%); best match', 'V2: USA (2000); A6 (A, 0.1%)'
    ]);
  });

  test('is empty without a subtype', () => {
    const {container} = render(<dl><SubtypeRow bestMatchingSubtype={null} subtypes={[]} /></dl>);
    expect(container.textContent).toBe('');
  });
});
