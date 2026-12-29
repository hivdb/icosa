import React from 'react';
import {describe, expect, it, vi} from 'vitest';
import {renderHook, waitFor} from '@testing-library/react';

import useSmartAsync from '../../../src/utils/use-smart-async';

describe('useSmartAsync', () => {
  it('returns the loaded data', async () => {
    const promiseFn = vi.fn(async ({key}: {key: string}) => `data-${key}`);
    const {result, rerender} = renderHook(
      () => useSmartAsync<string>({promiseFn, key: 'a'})
    );
    expect(result.current).toEqual({data: undefined, isPending: true});
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.data).toBe('data-a');
    rerender();
    expect(promiseFn).toHaveBeenCalledTimes(1);
  });

  it('loads again for another key and ignores the outdated result', async () => {
    const finish: Record<string, (data: string) => void> = {};
    const promiseFn = ({key}: {key: string}) => new Promise<string>(resolve => {
      finish[key] = resolve;
    });
    const {result, rerender} = renderHook(
      ({key}) => useSmartAsync<string>({promiseFn, key}),
      {initialProps: {key: 'a'}}
    );
    rerender({key: 'b'});
    finish.b('second');
    await waitFor(() => expect(result.current.data).toBe('second'));
    finish.a('first');
    await Promise.resolve();
    expect(result.current.data).toBe('second');
  });

  it('throws the error of the promise while rendering', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const promiseFn = async () => {
      throw new Error('Unavailable');
    };
    let caught: Error | undefined;
    class Boundary extends React.Component<React.PropsWithChildren> {
      state = {failed: false};
      static getDerivedStateFromError(error: Error) {
        caught = error;
        return {failed: true};
      }
      render() {
        return this.state.failed ? null : this.props.children;
      }
    }
    renderHook(() => useSmartAsync({promiseFn}), {wrapper: Boundary});
    await waitFor(() => expect(caught?.message).toBe('Unavailable'));
    vi.restoreAllMocks();
  });
});
