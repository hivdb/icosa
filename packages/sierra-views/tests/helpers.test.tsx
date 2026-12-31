import {act, render, renderHook, screen} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';

import {useBackToForm, useCopyLink} from '../src/helpers';

describe('useBackToForm', () => {
  it('only leaves a report which has no input', () => {
    const router = {replace: vi.fn()};
    const match = {
      location: {pathname: '/hivdb/by-patterns/report/'}
    } as any;
    const {rerender} = renderHook(
      ({isMissing}) => useBackToForm(isMissing, {match, router}),
      {initialProps: {isMissing: false}}
    );
    expect(router.replace).not.toHaveBeenCalled();
    rerender({isMissing: true});
    rerender({isMissing: true});
    expect(router.replace.mock.calls)
      .toEqual([[{pathname: '/hivdb/by-patterns/'}]]);
  });
});

describe('useCopyLink', () => {
  function Button() {
    const {iconRef, onCopy} = useCopyLink();
    return <button onClick={onCopy}><span ref={iconRef}>Copy</span></button>;
  }

  /** Click the button while the clipboard does this. */
  async function click(writeText: () => Promise<void>) {
    vi.stubGlobal('navigator', {clipboard: {writeText}});
    const page = render(<Button />);
    const icon = screen.getByText('Copy');
    await act(async () => icon.click());
    return {icon, ...page};
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('shows the check mark for ten seconds, even after leaving', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn(async () => {});
    const {icon, unmount} = await click(writeText);
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    expect(icon.dataset).toHaveProperty('onclick');
    unmount();
    vi.advanceTimersByTime(10000);
    expect(icon.dataset).not.toHaveProperty('onclick');
  });

  it('tells when the browser does not allow it', async () => {
    const alert = vi.spyOn(window, 'alert').mockReturnValue();
    const {icon} = await click(() => Promise.reject(new Error('denied')));
    expect(alert).toHaveBeenCalledWith('Unable to copy the link: denied');
    expect(icon.dataset).not.toHaveProperty('onclick');
    alert.mockRestore();
  });
});
