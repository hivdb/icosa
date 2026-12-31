import React from 'react';
import { render, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

vi.mock('found', () => ({
  useRouter: () => ({ router: { push: vi.fn() }, match: { location: { hash: '' } } })
}));

import References, { ReferenceContext, RefLink, useReference } from '../../src/references';

function Page({ show = true, title = 'T', tick = 0 }: { show?: boolean; title?: string; tick?: number }) {
  const ctx = useReference();
  return (
    <ReferenceContext.Provider value={ctx}>
      <p data-tick={tick}>
        {show ? <RefLink name="Foo" title={title} /> : null}
        <RefLink name="Bar" title="B" />
        <RefLink name="Foo" title={title} />
      </p>
      <References />
    </ReferenceContext.Provider>
  );
}

const flush = () => act(async () => { await new Promise(r => setTimeout(r, 5)); });

/** Ids of the links in the text, and the targets of the back links */
function ids(root: HTMLElement) {
  return {
    links: [...root.querySelectorAll('p a')].map(a => a.id),
    back: [...root.querySelectorAll('ol a[class*=back]')].map(a => a.getAttribute('href')!.slice(1))
  };
}

const EXPECTED = {
  links: ['1_foo_1', '2_bar_1', '1_foo_2'],
  back: ['1_foo_1', '1_foo_2', '2_bar_1']
};

describe('Count of reference links', () => {
  it('counts each link once', async () => {
    const { container } = render(<Page />);
    await flush();
    expect(ids(container)).toEqual(EXPECTED);
  });

  it('does not change when the page renders again', async () => {
    const { container, rerender } = render(<Page />);
    for (let tick = 1; tick < 5; tick++) {
      rerender(<Page tick={tick} />);
    }
    await flush();
    expect(ids(container)).toEqual(EXPECTED);
  });

  it('does not change when the data of a reference changes', async () => {
    const { container, rerender } = render(<Page />);
    rerender(<Page title="Other" />);
    await flush();
    expect(ids(container)).toEqual(EXPECTED);
  });

  it('is right in StrictMode', async () => {
    const { container } = render(<React.StrictMode><Page /></React.StrictMode>);
    await flush();
    expect(ids(container)).toEqual(EXPECTED);
  });

  it('settles when links in the list disagree about a reference', async () => {
    function Nested() {
      const ctx = useReference();
      return (
        <ReferenceContext.Provider value={ctx}>
          <p>
            <RefLink name="Foo">
              see <RefLink name="Bar" title="A" />
              {' and '}<RefLink name="Bar" title="B" />
            </RefLink>
          </p>
          <References />
        </ReferenceContext.Provider>
      );
    }
    const { container } = render(<Nested />);
    await flush();
    expect(ids(container).back).toEqual(['1_foo_1', '2_bar_1', '2_bar_2']);
  });

  it('forgets a link which is removed', async () => {
    const { container, rerender } = render(<Page />);
    for (let i = 0; i < 3; i++) {
      rerender(<Page show={false} />);
      await flush();
      expect(ids(container)).toEqual({ links: ['2_bar_1', '1_foo_1'], back: ['1_foo_1', '2_bar_1'] });
      rerender(<Page />);
      await flush();
    }
    const { links, back } = ids(container);
    expect([...links].sort()).toEqual([...back].sort());
    expect(back).toEqual(EXPECTED.back);
  });
});
