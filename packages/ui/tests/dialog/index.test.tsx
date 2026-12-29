import {act, render, screen, fireEvent} from '@testing-library/react';
import {afterEach, beforeEach, describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

import Dialog, {useCloseDialog} from '../../src/dialog';

function Content() {
  const close = useCloseDialog();
  return <button type="button" onClick={close}>Cancel</button>;
}

describe('Dialog', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const show = (closeOnBlur?: boolean) => {
    const onClose = vi.fn();
    render(
      <Dialog
        onClose={onClose} closeOnBlur={closeOnBlur} width="42rem" label="Merge"
      >
        <Content />
      </Dialog>
    );
    return onClose;
  };

  it('has a name and a width', () => {
    show();
    const dialog = screen.getByRole('dialog', {name: 'Merge'});
    expect(dialog.style.width).toBe('42rem');
  });

  it.each(['Close', 'Cancel'])('closes after the animation by "%s"', name => {
    const onClose = show();
    fireEvent.click(screen.getByRole('button', {name}));
    expect(onClose).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes by a click next to it, but not inside', () => {
    const onClose = show();
    const dialog = screen.getByRole('dialog');
    fireEvent.click(dialog);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(dialog.parentElement!);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open with closeOnBlur={false}', () => {
    const onClose = show(false);
    fireEvent.click(screen.getByRole('dialog').parentElement!);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onClose).not.toHaveBeenCalled();
  });
});
