import React from 'react';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import {createFarceRouter, createRender, makeRouteConfig, Route, resolver} from 'found';
import {MemoryProtocol, queryMiddleware} from 'farce';

import RefLink from '../../src/references/reference-link';
import ReferenceContext, {
  ReferenceObject
} from '../../src/references/reference-context';

let hash: string;

function renderInRouter(children: React.ReactNode) {
  const Router = createFarceRouter({
    historyProtocol: new MemoryProtocol('/'),
    historyMiddlewares: [queryMiddleware],
    routeConfig: makeRouteConfig(
      <Route path="/" render={({match}: any) => {
        hash = match.location.hash;
        return <ReferenceContext.Provider value={new ReferenceObject({})}>
          {children}
          <ul><li data-testid="item">
            <span id="ref__Rhee2003_1" /><span id="ref__1" />
          </li></ul>
        </ReferenceContext.Provider>;
      }} />
    ),
    render: createRender({})
  });
  return render(<Router resolver={resolver} />);
}

const REFERENCE = {
  authors: 'Rhee SY, Gonzales MJ',
  title: 'Human immunodeficiency virus reverse transcriptase database',
  journal: 'Nucleic Acids Res',
  year: 2003
};

describe('RefLink', () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it('shows the reference, which leads to the list', async () => {
    renderInRouter(<><RefLink {...REFERENCE} /><RefLink name="Other" /></>);
    await waitFor(() => (
      expect(screen.getByText('[2]')).toBeInTheDocument()
    ));
    // the link is replaced once the references are loaded
    await act(() => new Promise(resolve => setTimeout(resolve, 50)));
    const link = screen.getByText('[1]');
    expect(screen.queryByText(/reverse transcriptase/)).toBeNull();

    fireEvent.click(link);
    await waitFor(() => (
      expect(screen.getByText(/reverse transcriptase/)).toBeInTheDocument()
    ));

    const target = link.getAttribute('href')!;
    const item = screen.getByTestId('item');
    item.firstElementChild!.id = target.slice(1);
    fireEvent.click(screen.getByRole('link', {name: '1'}));
    await waitFor(() => expect(hash).toBe(target));
    await waitFor(() => (
      expect(item).toHaveAttribute('data-anchor-focused')
    ));
  });

  it('gets the focus if it is in the address', async () => {
    const {unmount} = renderInRouter(<RefLink {...REFERENCE} group="g" />);
    const {id} = await screen.findByText('[1]');
    expect(id).toMatch(/^g__/);
    unmount();

    window.location.hash = id;
    renderInRouter(<RefLink {...REFERENCE} group="g" />);
    await waitFor(() => (
      expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
    ));
    const [link] = vi.mocked(HTMLElement.prototype.scrollIntoView).mock.contexts;
    expect(link).toHaveTextContent('[1]');
    expect(link).toHaveAttribute('data-anchor-focused');
    window.location.hash = '';
  });

  it('shows nothing without a list', () => {
    const {container} = render(<RefLink {...REFERENCE} />);
    expect(container).toBeEmptyDOMElement();
  });
});
