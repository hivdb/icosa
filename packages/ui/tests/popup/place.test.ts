import {place} from '../../src/popup/place';

// popup 100 x 40, margin 6
const VIEW = {width: 1000, height: 600};
const SIZE = {width: 100, height: 40};
const anchor = (top: number, left: number, width = 20, height = 20) => ({
  top, bottom: top + height, left, right: left + width, width, height
});

test.each([
  ['above, centered', anchor(300, 500), {side: 'top', top: 254, left: 460, arrow: 50}],
  ['below without room above', anchor(30, 500), {side: 'bottom', top: 56, left: 460, arrow: 50}],
  ['kept off the left edge', anchor(300, 0), {side: 'top', top: 254, left: 6, arrow: 14}],
  ['kept off the right edge', anchor(300, 970), {side: 'top', top: 254, left: 894, arrow: 86}]
])('a popup above its trigger: %s', (_, rect, expected) => {
  expect(place(rect, SIZE, VIEW)).toEqual(expected);
});

test.each([
  ['left', anchor(300, 500), {side: 'left', top: 290, left: 394, arrow: 20}],
  ['right', anchor(300, 500), {side: 'right', top: 290, left: 526, arrow: 20}],
  ['left', anchor(300, 50), {side: 'right', top: 290, left: 76, arrow: 20}],
  ['left', anchor(0, 500), {side: 'left', top: 6, left: 394, arrow: 14}],
  ['bottom', anchor(560, 500), {side: 'top', top: 514, left: 460, arrow: 50}],
  // as wide as the window
  ['left', anchor(300, 0, 1000), {side: 'top', top: 254, left: 450, arrow: 50}]
] as const)('a popup at the %s of %o', (side, rect, expected) => {
  expect(place(rect, SIZE, VIEW, side)).toEqual(expected);
});

test('a popup without room is on the side with the most', () => {
  const large = {width: 2000, height: 400};
  expect(place(anchor(200, 500), large, VIEW).side).toBe('bottom');
  expect(place(anchor(400, 500), large, VIEW).side).toBe('top');
});
