import {renderHook, act} from '@testing-library/react';
import {describe, expect, it, beforeEach} from 'vitest';

import createPersistedStateHook from '../../../src/utils/use-persisted-state';

describe('usePersistedState', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('persists state across renders', () => {
    const useCounter = createPersistedStateHook<number>('persisted-counter');
    const {result} = renderHook(() => useCounter(0));
    expect(result.current[0]).toBe(0);
    act(() => result.current[1](1));
    expect(result.current[0]).toBe(1);

    const {result: result2} = renderHook(() => useCounter(0));
    expect(result2.current[0]).toBe(1);
  });

  it('supports functional updates', () => {
    const useVal = createPersistedStateHook<number>('persisted-func');
    const {result} = renderHook(() => useVal(2));
    act(() => result.current[1](v => v * 5));
    expect(result.current[0]).toBe(10);

    const {result: result2} = renderHook(() => useVal(0));
    expect(result2.current[0]).toBe(10);
  });

  it('reads and writes the format of earlier versions', () => {
    localStorage.setItem('opt', '{"a":1}');
    const useOpt = createPersistedStateHook<Record<string, number>>('opt');
    const {result} = renderHook(() => useOpt({}));
    expect(result.current[0]).toEqual({a: 1});
    act(() => result.current[1]({a: 2}));
    expect(localStorage.getItem('opt')).toBe('{"a":2}');
  });

  it('updates other components and follows other tabs', () => {
    const useVal = createPersistedStateHook<number>('shared');
    const {result: first} = renderHook(() => useVal(0));
    const {result: second} = renderHook(() => useVal(0));
    act(() => first.current[1](3));
    expect(second.current[0]).toBe(3);
    act(() => {
      localStorage.setItem('shared', '4');
      window.dispatchEvent(new StorageEvent('storage', {key: 'shared'}));
    });
    expect(first.current[0]).toBe(4);
  });

  it('uses the initial value when the stored one is broken', () => {
    localStorage.setItem('broken', '{');
    const useVal = createPersistedStateHook<number>('broken');
    const {result} = renderHook(() => useVal(7));
    expect(result.current[0]).toBe(7);
  });
});
