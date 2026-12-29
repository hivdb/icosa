import {render, screen} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

vi.mock('found', () => ({
  Link: ({to, children, ...props}: any) => <a href={to} {...props}>{children}</a>
}));

import Breadcrumb from '../../src/breadcrumb';

describe('Breadcrumb', () => {
  it('links the pages and marks the current one', () => {
    render(
      <Breadcrumb
        paths={[
          {to: '/', label: 'Home'},
          {to: '/patients/', label: 'Patients', isCurrent: true}
        ]}
      />
    );
    const [home, patients] = screen.getAllByRole('link');
    expect(home).toHaveAttribute('href', '/');
    expect(home).not.toHaveAttribute('aria-current');
    expect(patients).toHaveAttribute('aria-current', 'page');
  });
});
