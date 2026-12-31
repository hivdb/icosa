import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

const push = vi.fn();
vi.mock('found', () => ({
  useRouter: () => ({
    match: {location: {pathname: '/page/', hash: ''}}, router: {push}
  })
}));

import References, {ReferenceContext} from '../../src/references';
import type {ReferenceObject} from
  '../../src/references/reference-context';

const reference = {
  authors: 'Doe', year: '2020', title: 'Study', name: 'doe', number: 1
};

function renderList(...references: {itemId: string; linkIds: string[]}[]) {
  const context = {
    ensureLoaded: (
      callback: (context: {getLinkedReferences: () => object[]}) => unknown
    ) => callback({
      getLinkedReferences: () => references.map(
        ref => ({...reference, ...ref})
      )
    }),
    getVersion: () => 0,
    listenOnUpdate: () => () => undefined
  };
  return render(
    <ReferenceContext.Provider value={context as unknown as ReferenceObject}>
      <References />
    </ReferenceContext.Provider>
  );
}

describe('list of references', () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    scrollIntoView.mockClear();
    push.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => { window.location.hash = ''; });

  it('goes to the reference of the address', async () => {
    window.location.hash = '#ref__doe';
    renderList(
      {itemId: 'doe', linkIds: ['cite-1']},
      {itemId: 'other', linkIds: ['cite-2']}
    );
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(1));
    expect(scrollIntoView.mock.instances[0]).toHaveProperty('id', 'ref__doe');
  });

  it('stays if the address is of something else', async () => {
    window.location.hash = '#elsewhere';
    renderList({itemId: 'doe', linkIds: ['cite-1']});
    await new Promise(resolve => { setTimeout(resolve, 10); });
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('leaves out references without a link', () => {
    renderList({itemId: 'doe', linkIds: []});
    expect(screen.queryAllByRole('listitem')).toEqual([]);
  });

  it('numbers the links back to the text', () => {
    renderList({itemId: 'doe', linkIds: ['cite-1', 'cite-2']});
    const links = screen.getAllByRole('link');
    expect(links.map(link => link.textContent)).toEqual(['1.1', '1.2']);
    fireEvent.click(links[1]);
    expect(push).toHaveBeenCalledWith({pathname: '/page/', hash: '#cite-2'});
  });

  it('is empty without a context', () => {
    render(<References />);
    expect(screen.getByRole('list').textContent).toBe('');
  });
});
