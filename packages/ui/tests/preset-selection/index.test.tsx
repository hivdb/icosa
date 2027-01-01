import {fireEvent, render, screen} from '@testing-library/react';
import RouterContext from 'found/RouterContext';

import PresetSelection from '../../src/preset-selection';
import type {PresetSelectionProps} from '../../src/preset-selection';

const push = vi.fn();

function renderAt(pathname: string, props: Partial<PresetSelectionProps> = {}) {
  return render(
    <RouterContext.Provider value={{router: {push}, match: {location: {pathname}}}}>
      <PresetSelection
        placeholder="Choose a gene..."
        options={[
          {value: 'foo', label: 'Foo'},
          {value: 'bar', label: <em>Bar</em>}
        ]}
        {...props} />
    </RouterContext.Provider>
  );
}

test.each([
  ['/viewer/', 'Choose a gene...'],
  ['/viewer/foo/', 'Foo'],
  ['/viewer/foo', 'Foo']
])('opens the chosen page from %s', (pathname, shown) => {
  push.mockClear();
  renderAt(pathname);
  fireEvent.mouseDown(screen.getByText(shown), {button: 0});
  fireEvent.click(screen.getByText('Bar'));
  expect(push.mock.calls).toEqual([['/viewer/bar/']]);
});

test('can be small, with a class of the website', () => {
  const {container} = renderAt('/viewer/', {size: 'small', className: 'mine'});
  expect(container.querySelector('.mine')!.className).toMatch(/small/);
});
