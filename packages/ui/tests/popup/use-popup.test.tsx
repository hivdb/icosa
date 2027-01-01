import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';

import {usePopup} from '../../src/popup';
import type {PopupOptions} from '../../src/popup';


const isDescribedBy = (text: string) => (trigger: Element) => {
  const id = trigger.getAttribute('aria-describedby');
  return id !== null && document.getElementById(id)?.textContent === text;
};

function Triggers(options: PopupOptions) {
  const {triggerProps, popup} = usePopup(options);
  return (
    <div data-testid="box">
      <a href="#v" {...triggerProps('V: 19 / 1,944 persons')}>V</a>
      <a href="#i" {...triggerProps('I: 3 / 1,944 persons')}>I</a>
      {popup}
    </div>
  );
}


// a styled popup, not the native title tooltip: shown on hover and
// on keyboard focus, describing its trigger
test('hover and focus show the trigger\'s popup, describing it', () => {
  render(<Triggers />);
  const [v, i] = screen.getAllByRole('link');
  expect(screen.queryByRole('tooltip')).toBeNull();

  fireEvent.mouseEnter(v);
  expect(screen.getByRole('tooltip')).toHaveProperty('textContent', 'V: 19 / 1,944 persons');
  expect(v).toSatisfy(isDescribedBy('V: 19 / 1,944 persons'));

  fireEvent.focus(i);
  expect(screen.getAllByRole('tooltip')).toHaveLength(1);
  expect(i).toSatisfy(isDescribedBy('I: 3 / 1,944 persons'));
  expect(v.getAttribute('aria-describedby')).toBeNull();
});


// outside the trigger's box (e.g. a table clipping its overflow)
test('the popup is rendered outside the trigger\'s box', () => {
  render(<Triggers />);
  fireEvent.mouseEnter(screen.getAllByRole('link')[0]);
  expect(screen.getByTestId('box').contains(screen.getByRole('tooltip')))
    .toBe(false);
});


test.each<[string, 'mouseEnter' | 'focus', (el: Element) => void]>([
  ['mouse leave', 'mouseEnter', (el: Element) => fireEvent.mouseLeave(el)],
  ['blur', 'focus', (el: Element) => fireEvent.blur(el)],
  ['Escape', 'focus', () => fireEvent.keyDown(document, {key: 'Escape'})]
])('%s closes the popup', (_, open, close) => {
  render(<Triggers />);
  const [v] = screen.getAllByRole('link');
  fireEvent[open](v);
  close(v);
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(v.getAttribute('aria-describedby')).toBeNull();
});


// a mouse click can focus a trigger without a focus ring (Ctrl-click,
// middle-click): leaving it then closes the popup; only a trigger
// focused from the keyboard keeps its popup open
test('mouse leave keeps the popup open only for keyboard focus', () => {
  render(<Triggers />);
  const [v, i] = screen.getAllByRole('link');

  fireEvent.mouseEnter(v);
  fireEvent.mouseDown(v);
  act(() => v.focus());
  fireEvent.mouseLeave(v);
  expect(screen.queryByRole('tooltip')).toBeNull();

  act(() => i.focus());
  fireEvent.mouseEnter(i);
  fireEvent.mouseLeave(i);
  expect(screen.getByRole('tooltip')).toHaveProperty('textContent', 'I: 3 / 1,944 persons');
});


test('the popup can have a class of the website', () => {
  function Styled() {
    const {triggerProps, popup} = usePopup({className: 'small'});
    return <><button {...triggerProps('Details')}>?</button>{popup}</>;
  }
  render(<Styled />);
  fireEvent.focus(screen.getByRole('button'));
  expect(screen.getByRole('tooltip').classList).toContain('small');
});


test('the popup follows its trigger', () => {
  render(<Triggers />);
  const [v] = screen.getAllByRole('link');
  fireEvent.mouseEnter(v);
  v.getBoundingClientRect = () => new DOMRect(200, 300, 20, 20);
  fireEvent.scroll(window);
  expect(screen.getByRole('tooltip').style.top).toBe('294px');
});


describe('with a delay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('a pointer that only passes does not open the popup', () => {
    render(<Triggers delay={300} />);
    const [v] = screen.getAllByRole('link');
    fireEvent.mouseEnter(v);
    act(() => void vi.advanceTimersByTime(200));
    fireEvent.mouseLeave(v);
    act(() => void vi.advanceTimersByTime(300));
    expect(screen.queryByRole('tooltip')).toBeNull();

    fireEvent.mouseEnter(v);
    act(() => void vi.advanceTimersByTime(300));
    expect(screen.getByRole('tooltip').textContent).toContain('V: 19');
  });
});


function Help({onParentClick, ...options}: PopupOptions & {onParentClick?: () => void}) {
  const {triggerProps, popup} = usePopup(options);
  return (
    <div onClick={onParentClick}>
      <button {...triggerProps(<>
        <a href="#first">first</a> or <a href="#last">last</a>
      </>)}>?</button>
      {popup}
      <button>next</button>
    </div>
  );
}

const pressTab = (shiftKey = false) => fireEvent.keyDown(
  document.activeElement!, {key: 'Tab', shiftKey}
);

describe('an interactive popup', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('stays open while the pointer is in it', () => {
    render(<Help interactive />);
    const trigger = screen.getByText('?');
    fireEvent.mouseEnter(trigger);
    fireEvent.mouseLeave(trigger);
    act(() => void vi.advanceTimersByTime(50));
    const popup = screen.getByRole('tooltip');
    fireEvent.mouseEnter(popup);
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('tooltip')).not.toBeNull();

    fireEvent.mouseLeave(popup);
    act(() => void vi.advanceTimersByTime(100));
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('stays open when the pointer is pressed in it', () => {
    render(<Help interactive />);
    const trigger = screen.getByText('?');
    act(() => trigger.focus());
    const popup = screen.getByRole('tooltip');
    fireEvent.mouseEnter(popup);
    fireEvent.mouseDown(popup);
    act(() => trigger.blur());
    expect(screen.queryByRole('tooltip')).not.toBeNull();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('the Tab key goes through its links', () => {
    render(<Help interactive />);
    const trigger = screen.getByText('?');
    act(() => trigger.focus());
    // false when the browser should not move the focus itself
    expect(pressTab()).toBe(false);
    expect(document.activeElement).toBe(screen.getByText('first'));
    expect(pressTab(true)).toBe(false);
    expect(document.activeElement).toBe(trigger);

    pressTab();
    act(() => screen.getByText('last').focus());
    // from the trigger, the browser moves on to the next button
    expect(pressTab()).toBe(true);
    expect(document.activeElement).toBe(trigger);
    act(() => screen.getByText('next').focus());
    expect(screen.queryByRole('tooltip')).toBeNull();
  });

  test('Escape returns the focus to the trigger', () => {
    render(<Help interactive />);
    const trigger = screen.getByText('?');
    act(() => trigger.focus());
    pressTab();
    fireEvent.keyDown(document.activeElement!, {key: 'Escape'});
    expect(document.activeElement).toBe(trigger);
    expect(screen.queryByRole('tooltip')).toBeNull();
  });
});


test('a click opens and closes the popup', () => {
  const onParentClick = vi.fn();
  render(<Help on="click" arrow onParentClick={onParentClick} />);
  const trigger = screen.getByText('?');
  fireEvent.mouseEnter(trigger);
  expect(screen.queryByRole('tooltip')).toBeNull();

  fireEvent.click(trigger);
  expect(document.activeElement).toBe(screen.getByText('first'));
  fireEvent.click(screen.getByRole('tooltip'));
  expect(screen.queryByRole('tooltip')).not.toBeNull();
  fireEvent.click(trigger);
  expect(screen.queryByRole('tooltip')).toBeNull();

  fireEvent.click(trigger);
  fireEvent.mouseDown(screen.getByText('next'));
  expect(screen.queryByRole('tooltip')).toBeNull();
  // the popup is not part of what surrounds the trigger
  expect(onParentClick).not.toHaveBeenCalled();
});


test('keeps another description of the trigger', () => {
  function Described() {
    const {triggerProps, popup} = usePopup();
    return <>
      <button aria-describedby="other" {...triggerProps('Details')}>?</button>
      {popup}
    </>;
  }
  render(<Described />);
  const trigger = screen.getByRole('button');
  fireEvent.focus(trigger);
  expect(trigger.getAttribute('aria-describedby'))
    .toBe(`other ${screen.getByRole('tooltip').id}`);
  fireEvent.blur(trigger);
  expect(trigger.getAttribute('aria-describedby')).toBe('other');
});
