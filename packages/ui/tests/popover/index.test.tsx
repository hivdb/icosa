import React from 'react';
import {act, fireEvent, render, screen} from '@testing-library/react';

import {place, usePopover} from '../../src/popover';


const isDescribedBy = (text: string) => (trigger: Element) => {
  const id = trigger.getAttribute('aria-describedby');
  return id !== null && document.getElementById(id)?.textContent === text;
};

function Triggers() {
  const {triggerProps, popover} = usePopover();
  return (
    <div data-testid="box">
      <a href="#v" {...triggerProps('V: 19 / 1,944 persons')}>V</a>
      <a href="#i" {...triggerProps('I: 3 / 1,944 persons')}>I</a>
      {popover}
    </div>
  );
}


// a styled popover, not the native title tooltip: shown on hover and
// on keyboard focus, describing its trigger
test('hover and focus show the trigger\'s popover, describing it', () => {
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
test('the popover is rendered outside the trigger\'s box', () => {
  render(<Triggers />);
  fireEvent.mouseEnter(screen.getAllByRole('link')[0]);
  expect(screen.getByTestId('box').contains(screen.getByRole('tooltip')))
    .toBe(false);
});


test.each<[string, 'mouseEnter' | 'focus', (el: Element) => void]>([
  ['mouse leave', 'mouseEnter', (el: Element) => fireEvent.mouseLeave(el)],
  ['blur', 'focus', (el: Element) => fireEvent.blur(el)],
  ['Escape', 'focus', () => fireEvent.keyDown(document, {key: 'Escape'})]
])('%s closes the popover', (_, open, close) => {
  render(<Triggers />);
  const [v] = screen.getAllByRole('link');
  fireEvent[open](v);
  close(v);
  expect(screen.queryByRole('tooltip')).toBeNull();
  expect(v.getAttribute('aria-describedby')).toBeNull();
});


// a mouse click can focus a trigger without a focus ring (Ctrl-click,
// middle-click): leaving it then closes the popover; only a trigger
// focused from the keyboard keeps its popover open
test('mouse leave keeps the popover open only for keyboard focus', () => {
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


// window 1000 wide, popover 100 x 40, margin 6
const WINDOW = {width: 1000};
const SIZE = {width: 100, height: 40};
const anchor = (top: number, left: number, width = 20) => ({
  top, bottom: top + 20, left, width
});

test.each([
  ['above, centered', anchor(300, 500), {top: 254, left: 460}],
  ['below when no room above', anchor(30, 500), {top: 56, left: 460}],
  ['kept off the left edge', anchor(300, 0), {top: 254, left: 6}],
  ['kept off the right edge', anchor(300, 990), {top: 254, left: 894}]
])('place: %s', (_, rect, position) => {
  expect(place(rect, SIZE, WINDOW)).toEqual(position);
});


test('the popover can have a class of the website', () => {
  function Styled() {
    const {triggerProps, popover} = usePopover({className: 'small'});
    return <><button {...triggerProps('Details')}>?</button>{popover}</>;
  }
  render(<Styled />);
  fireEvent.focus(screen.getByRole('button'));
  expect(screen.getByRole('tooltip').classList).toContain('small');
});


test('the popover follows its trigger', () => {
  render(<Triggers />);
  const [v] = screen.getAllByRole('link');
  fireEvent.mouseEnter(v);
  v.getBoundingClientRect = () => new DOMRect(200, 300, 20, 20);
  fireEvent.scroll(window);
  expect(screen.getByRole('tooltip').style.top).toBe('294px');
});
