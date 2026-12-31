import {render, renderHook, act} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import useReportPaginator from '../../../src/report/report-paginator';
import useScrollObserver from '@hivdb/hooks/use-scroll-observer';

vi.mock('@hivdb/hooks/use-scroll-observer', () => ({
  __esModule: true,
  default: vi.fn(() => ({
    onObserve: vi.fn(),
    onDisconnect: vi.fn(),
    scrollTo: vi.fn()
  }))
}));

describe('useReportPaginator', () => {
  it('invokes scrollTo on selection', () => {
    const scrollTo = vi.fn();
    (useScrollObserver as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
      onObserve: vi.fn(),
      onDisconnect: vi.fn(),
      scrollTo
    });

    const {result} = renderHook(() =>
      useReportPaginator({
        inputObjs: [{name: 'a'}],
        loaded: true,
        output: '',
        currentSelected: {index: 0, name: 'a'},
        fetchAnother: vi.fn().mockResolvedValue(undefined),
        children: null
      })
    );

    act(() => {
      result.current.paginator.props.onSelect('a');
    });

    expect(scrollTo).toHaveBeenCalled();
  });

  it('shows that it sticks to the top if the page is scrolled already', () => {
    const fixedAt = (scrollY: number) => {
      vi.stubGlobal('scrollY', scrollY);
      const {result} = renderHook(() =>
        useReportPaginator({
          inputObjs: [{name: 'a'}],
          loaded: true,
          output: '',
          currentSelected: {index: 0, name: 'a'},
          fetchAnother: vi.fn().mockResolvedValue(undefined),
          children: null
        })
      );
      const {container, unmount} = render(result.current.paginator);
      const fixed = container.firstElementChild?.getAttribute('data-fixed');
      unmount();
      vi.unstubAllGlobals();
      return fixed;
    };
    expect(fixedAt(0)).toBe('false');
    expect(fixedAt(200)).toBe('true');
  });
});
