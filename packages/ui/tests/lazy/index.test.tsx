import React from 'react';
import {describe, it, expect, vi} from 'vitest';
import {act, render, screen} from '@testing-library/react';
import lazy from '../../src/lazy';

function Hello({name}: {name: string}) {
  return <p>Hello {name}</p>;
}

describe('lazy', () => {
  it('shows the fallback, then the component without a delay', async () => {
    let finish: () => void = () => {};
    const load = vi.fn(() => new Promise<{default: typeof Hello}>(resolve => {
      finish = () => resolve({default: Hello});
    }));
    const LazyHello = lazy(load, {fallback: 'Wait'});
    expect(load).not.toHaveBeenCalled();
    const {container} = render(<LazyHello name="A" />);
    expect(container.textContent).toBe('Wait');
    await act(async () => finish());
    expect(container.textContent).toBe('Hello A');
  });

  it('loads once and renders directly afterwards', async () => {
    const load = vi.fn(async () => ({default: Hello}));
    const LazyHello = lazy(load);
    const {container, rerender} = render(
      <><LazyHello name="A" /><LazyHello name="B" /></>
    );
    expect(await screen.findByText('Hello B')).toBeTruthy();
    rerender(<div><LazyHello name="C" /></div>);
    expect(container.textContent).toBe('Hello C');
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('works in strict mode and when unmounted early', async () => {
    const LazyHello = lazy(async () => ({default: Hello}));
    render(<LazyHello name="gone" />).unmount();
    render(<React.StrictMode><LazyHello name="A" /></React.StrictMode>);
    expect(await screen.findByText('Hello A')).toBeTruthy();
  });

  it('passes a failure on to the error boundary', async () => {
    class Boundary extends React.Component<React.PropsWithChildren> {
      state = {message: ''};
      static getDerivedStateFromError({message}: Error) {
        return {message};
      }
      render() {
        return this.state.message || this.props.children;
      }
    }
    const silent = vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = lazy<object>(() => Promise.reject(new Error('No network')));
    render(<Boundary><Broken /></Boundary>);
    expect(await screen.findByText('No network')).toBeTruthy();
    silent.mockRestore();
  });
});
