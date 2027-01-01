import {act, fireEvent, render, screen} from '@testing-library/react';
import {HoverPopup} from '../../src/popup';

describe('HoverPopup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders only the children without a message', () => {
    const {container} = render(<HoverPopup>Trigger</HoverPopup>);
    expect(container.innerHTML).toBe('Trigger');
  });

  it('shows the message after the delay', () => {
    const {rerender} = render(
      <HoverPopup delay={300} className="small" message="Old">M184V</HoverPopup>
    );
    const trigger = screen.getByText('M184V');
    expect(trigger.classList).toContain('small-trigger');
    expect(trigger.dataset.noUnderline).toBeUndefined();
    fireEvent.mouseEnter(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
    act(() => void vi.advanceTimersByTime(300));
    const popup = screen.getByRole('tooltip');
    expect(popup.textContent).toBe('Old');
    expect(popup.classList).toContain('small-content');
    expect(popup.querySelector('svg')!.classList).toContain('small-arrow');

    // an open popup is not out of date
    rerender(
      <HoverPopup noUnderline message={<a href="#x">New</a>}>M184V</HoverPopup>
    );
    expect(screen.getByRole('tooltip').textContent).toBe('New');
    expect(screen.getByText('M184V').dataset.noUnderline).toBe('');
  });

  it('describes the control inside of it to the keyboard', () => {
    render(<HoverPopup message="Primer name"><input /></HoverPopup>);
    const input = screen.getByRole('textbox');
    act(() => input.focus());
    expect(input.getAttribute('aria-describedby'))
      .toBe(screen.getByRole('tooltip').id);
    act(() => input.blur());
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});
