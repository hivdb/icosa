import {renderHook, act} from '@testing-library/react';
import {beforeEach, describe, expect, it, vi} from 'vitest';

import useScrollObserver from '../src/use-scroll-observer';

class MockObserver {
  callback: any;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  constructor(cb: any) {
    this.callback = cb;
  }
}

describe('useScrollObserver', () => {
  beforeEach(() => {
    (global as any).IntersectionObserver = MockObserver as any;
    window.scrollTo = vi.fn();
  });

  it('observes and scrolls to elements', async () => {
    const asyncLoadNewItem = vi.fn().mockResolvedValue(undefined);
    const afterLoadNewItem = vi.fn();
    const {result} = renderHook(() =>
      useScrollObserver({
        loaded: true,
        disabled: false,
        currentSelected: {name: 'a'},
        asyncLoadNewItem,
        afterLoadNewItem
      })
    );

    const node = document.createElement('div');
    node.getBoundingClientRect = () => ({top: 1000, bottom: 1100} as any);

    act(() =>
      result.current.onObserve({name: 'a', index: 0, node})
    );

    await act(async () => {
      await result.current.scrollTo('a');
    });

    expect(asyncLoadNewItem).toHaveBeenCalledWith('a', true);
  });

  describe('with several nodes', () => {
    let observer: MockObserver;

    function setup(options = {}) {
      (global as any).IntersectionObserver = class extends MockObserver {
        constructor(callback: any) {
          super(callback);
          observer = this;
        }
      };
      const asyncLoadNewItem = vi.fn().mockResolvedValue(undefined);
      const afterLoadNewItem = vi.fn();
      const {result, unmount} = renderHook(() => useScrollObserver({
        loaded: true,
        currentSelected: {name: 'a'},
        asyncLoadNewItem,
        afterLoadNewItem,
        ...options
      }));
      const nodes = Object.fromEntries(['a', 'b', 'c'].map((name, index) => {
        const node = document.createElement('div');
        node.getBoundingClientRect = () => ({top: 1000, bottom: 1100}) as any;
        result.current.onObserve({name, index, node});
        return [name, node];
      }));
      /** Move nodes to these places, all of them visible */
      const scroll = (ys: Record<string, number>, ratio: number) => (
        observer.callback(Object.entries(ys).map(([name, y]) => ({
          target: nodes[name],
          boundingClientRect: {y},
          intersectionRatio: ratio,
          isIntersecting: ratio > 0
        })))
      );
      return {result, unmount, nodes, scroll, asyncLoadNewItem, afterLoadNewItem};
    }

    it('stops observing removed elements', () => {
      const {result, unmount, nodes} = setup();
      document.body.append(nodes.b);
      result.current.onDisconnect({name: 'b', index: 1, node: nodes.b});
      nodes.b.remove();
      result.current.onDisconnect({name: 'a', index: 0, node: nodes.a});
      expect(observer.unobserve.mock.calls).toEqual([[nodes.a]]);
      expect(observer.disconnect).not.toHaveBeenCalled();
      unmount();
      expect(observer.disconnect).toHaveBeenCalled();
    });

    it('loads the next one that appears', async () => {
      const {nodes, scroll, asyncLoadNewItem, afterLoadNewItem} = setup();
      // scrolling up: they come from above
      await scroll({b: 300, c: 500}, 0.2);
      expect(asyncLoadNewItem.mock.calls).toEqual([['c', true]]);
      expect(nodes.c.dataset.scrollObserveLoaded).toBe('yes');
      expect(nodes.b.dataset.scrollObserveLoaded).toBeUndefined();
      expect(afterLoadNewItem).toHaveBeenCalledTimes(1);

      // scrolling down
      await scroll({c: 400, b: 200}, 0.4);
      expect(asyncLoadNewItem).toHaveBeenLastCalledWith('b', true);

      // disappearing
      await scroll({b: 100}, 0.1);
      expect(asyncLoadNewItem).toHaveBeenCalledTimes(2);
    });

    it.each([{loaded: false}, {disabled: true}])(
      'loads nothing with %j',
      async options => {
        observer = undefined as any;
        const {scroll, asyncLoadNewItem} = setup(options);
        if (observer) {
          await scroll({b: 300}, 0.2);
        }
        expect(asyncLoadNewItem).not.toHaveBeenCalled();
      }
    );

    it('scrolls without loading again', async () => {
      const {result, nodes, asyncLoadNewItem} = setup();
      await result.current.scrollTo('b', undefined, true);
      expect(asyncLoadNewItem).not.toHaveBeenCalled();
      expect(window.scrollTo).toHaveBeenLastCalledWith(
        {top: 850, behavior: 'auto'}
      );

      // twice, since loading may move the node
      const calls = vi.mocked(window.scrollTo).mock.calls.length;
      nodes.b.getBoundingClientRect = () => ({top: 10, bottom: 90}) as any;
      const callback = vi.fn();
      await result.current.scrollTo('b', callback, true);
      expect(window.scrollTo).toHaveBeenCalledTimes(calls);

      await result.current.scrollTo('b', callback, true, true);
      expect(window.scrollTo).toHaveBeenCalledTimes(calls + 2);
    });

    it('forgets a node', async () => {
      const {result, nodes, asyncLoadNewItem} = setup();
      result.current.onDisconnect({name: 'b', index: 1, node: nodes.b});
      result.current.onDisconnect({name: 'c', index: 2, node: null});
      result.current.onObserve({name: 'd', index: 3, node: null});
      await result.current.scrollTo('b');
      expect(asyncLoadNewItem).not.toHaveBeenCalled();
    });
  });
});
