import {describe, it, expect, vi} from 'vitest';
import {renderHook} from '@testing-library/react';
import useWheelEvent from '../../src/paginator/use-wheel-event';

describe('useWheelEvent', () => {
  it('returns a ref object', () => {
    const {result} = renderHook(() => useWheelEvent({
      childItems: [{name: 'A'}, {name: 'B'}],
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    expect(result.current).toHaveProperty('current');
    expect(result.current.current).toBeNull();
  });

  it('ref can be assigned to an element', () => {
    const {result} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 15}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    const mockElement = document.createElement('nav');
    result.current.current = mockElement;
    
    expect(result.current.current).toBe(mockElement);
  });

  it('maintains stable ref across re-renders', () => {
    const {result, rerender} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 15}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    const firstRef = result.current;
    rerender();
    const secondRef = result.current;
    
    expect(firstRef).toBe(secondRef);
  });

  it('works with different child item counts', () => {
    const {result: result1} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 5}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    const {result: result2} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 20}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    expect(result1.current).toHaveProperty('current');
    expect(result2.current).toHaveProperty('current');
  });

  it('accepts different display numbers', () => {
    const {result} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 20}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 5,
      resetScrollOffset: vi.fn(),
      onScroll: vi.fn()
    }));
    
    expect(result.current).toHaveProperty('current');
  });

  it('accepts resetScrollOffset callback', () => {
    const resetScrollOffset = vi.fn();
    const {result} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 15}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset,
      onScroll: vi.fn()
    }));
    
    expect(result.current).toHaveProperty('current');
  });

  it('accepts onScroll callback', () => {
    const onScroll = vi.fn();
    const {result} = renderHook(() => useWheelEvent({
      childItems: Array.from({length: 15}, (_, i) => ({name: `Item ${i}`})),
      displayNums: 10,
      resetScrollOffset: vi.fn(),
      onScroll
    }));
    
    expect(result.current).toHaveProperty('current');
  });

  describe('with an element', () => {
    function attach(items: number) {
      const nav = document.createElement('nav');
      const onScroll = vi.fn();
      const resetScrollOffset = vi.fn();
      const props = {
        childItems: Array.from({length: items}),
        displayNums: 10,
        resetScrollOffset,
        onScroll
      };
      const {result, rerender, unmount} = renderHook(
        hookProps => useWheelEvent(hookProps), {initialProps: props}
      );
      result.current.current = nav;
      rerender({...props, childItems: [...props.childItems]});
      const wheel = (deltaX: number, deltaY: number) => {
        const event = new WheelEvent('wheel', {deltaY, cancelable: true});
        Object.assign(event, {wheelDeltaX: -deltaX, wheelDeltaY: -deltaY});
        nav.dispatchEvent(event);
        return event.defaultPrevented;
      };
      return {onScroll, resetScrollOffset, wheel, unmount};
    }

    it('scrolls once the wheel moved far enough', () => {
      const {onScroll, wheel} = attach(15);
      expect(wheel(0, 30)).toBe(true);
      expect(onScroll).not.toHaveBeenCalled();
      wheel(0, 30);
      expect(onScroll).toHaveBeenLastCalledWith(1);
      wheel(0, -200);
      expect(onScroll).toHaveBeenLastCalledWith(-2);
      wheel(400, 0);
      expect(onScroll).toHaveBeenLastCalledWith(3);
      wheel(-50, 10);
      expect(onScroll).toHaveBeenLastCalledWith(-1);
    });

    it('leaves the wheel to the page if all items are visible', () => {
      const {onScroll, wheel} = attach(10);
      expect(wheel(0, 100)).toBe(false);
      expect(onScroll).not.toHaveBeenCalled();
    });

    it('resets the scroll offset on request', () => {
      const {resetScrollOffset, unmount} = attach(15);
      const reset = () => (
        window.dispatchEvent(new Event('--sierra-paginator-reset-scroll'))
      );
      reset();
      expect(resetScrollOffset).toHaveBeenCalledTimes(1);
      unmount();
      reset();
      expect(resetScrollOffset).toHaveBeenCalledTimes(1);
    });
  });
});
