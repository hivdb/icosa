import {act, render, screen, waitFor} from '@testing-library/react';
import {describe, expect, it} from 'vitest';
import AsyncContext from '../src/async-context';

describe('AsyncContext', () => {
  it('loads value asynchronously', async () => {
    const {Provider, use} = AsyncContext<{foo: string}>({foo: 'default'});
    function Child() {
      const [val] = use();
      return <div>{val ? val.foo : 'loading'}</div>;
    }
    render(
      <Provider value={async () => ({foo: 'bar'})}>
        <Child />
      </Provider>
    );
    await waitFor(() => screen.getByText('bar'));
  });

  it('ignores a slow value that was replaced', async () => {
    const {Provider, Consumer} = AsyncContext('');
    const slow = Promise.withResolvers<string>();
    const child = <Consumer>{value => <div>{value}</div>}</Consumer>;
    const {rerender} = render(<Provider value={slow.promise}>{child}</Provider>);
    rerender(<Provider value="new">{child}</Provider>);
    await screen.findByText('new');
    await act(async () => slow.resolve('old'));
    expect(screen.getByText('new').textContent).toBe('new');
  });
});
