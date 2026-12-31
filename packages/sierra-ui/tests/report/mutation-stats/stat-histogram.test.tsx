import React from 'react';
import {fireEvent, render} from '@testing-library/react';
import SequenceReadsHistogram from '../../../src/report/mutation-stats/stat-histogram';

vi.mock('../../../src/report/mutation-stats/style.module.scss', () => ({default: {}}));

test('renders histogram bars for provided data', () => {
  const props = {
    usualSites: [{percentStart: 20, percentStop: 25, count: 10}],
    drmSites: [{percentStart: 20, percentStop: 25, count: 5}],
    unusualSites: [{percentStart: 20, percentStop: 25, count: 2}],
    unusualApobecSites: [{percentStart: 20, percentStop: 25, count: 1}],
    numPositions: 100
  };
  const {container} = render(<SequenceReadsHistogram {...props} />);
  // The component annotates bars with a data-value attribute for testing/tooltip
  expect(container.querySelectorAll('rect[data-value]').length).toBe(1);
});

test.each([
  // [usual, unusual, ratio]
  [0, 0, '0%'],
  [10, 2, '20%'],
  [10, 8, '> 50% (80%)'],
  [10, 30, '>> 50% (300%)']
])('shows the ratio of %i usual and %i unusual sites', (usual, unusual, ratio) => {
  const site = {percentStart: 20, percentStop: 25};
  const {container} = render(
    <SequenceReadsHistogram
     usualSites={[{...site, count: usual}]}
     drmSites={[{...site, count: 5}]}
     unusualSites={[{...site, count: unusual}]}
     unusualApobecSites={[{...site, count: 1}]}
     numPositions={100} />
  );
  const bar = container.querySelector('rect[data-value]')!;
  fireEvent.mouseMove(bar);
  expect(document.body.textContent)
    .toContain(`Unusual / Usual Ratio: ${ratio}`);
  // The upper part of the axis has another scale, which a gap shows
  expect(container.querySelectorAll('rect[fill="url(#rectGapPattern)"]'))
    .toHaveLength(unusual > 5 ? 1 : 0);
  fireEvent.mouseLeave(bar);
  expect(document.body.textContent).not.toContain('Unusual / Usual Ratio');
});
