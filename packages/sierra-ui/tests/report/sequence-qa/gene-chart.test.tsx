import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import GeneChart, {
  GeneChart as PlainChart
} from '../../../src/report/sequence-qa/gene-chart';

test('renders bars for mutations and frameshifts', () => {
  const gene = {name: 'PR', length: 10};
  const mutations = [{
    text: 'A1B',
    position: 1,
    primaryType: 'type',
    isApobecMutation: false,
    hasStop: false,
    isUnsequenced: false,
    isUnusual: false,
    isAmbiguous: false,
    isDRM: true
  }];
  const frameShifts = [{
    text: 'ins',
    position: 3,
    isInsertion: true,
    isDeletion: false
  }];
  const {container} = render(
    <GeneChart
      firstAA={1}
      lastAA={10}
      gene={gene}
      mutations={mutations}
      frameShifts={frameShifts}
      containerWidth={500}
    />
  );
  expect(container.querySelectorAll('rect').length).toBe(2);
});

describe('chart with tooltips', () => {
  const none = {
    primaryType: 'Other', isApobecMutation: false, hasStop: false,
    isUnsequenced: false, isUnusual: false, isAmbiguous: false, isDRM: false
  };
  const mutations = [
    {...none, text: 'A1B', position: 1, isDRM: true},
    {...none, text: 'A2C', position: 2},
    {...none, text: 'A3*', position: 3, hasStop: true},
    {...none, text: 'A4X', position: 4, isUnsequenced: true}
  ];
  const frameShifts = [
    {text: 'PR6ins1bp', position: 6, isInsertion: true, isDeletion: false},
    {text: 'PR7del1bp', position: 7, isInsertion: false, isDeletion: true}
  ];

  function renderChart(props = {}) {
    const {container} = render(
      <GeneChart
       firstAA={NaN} lastAA={NaN} gene={{name: 'PR', length: 99}}
       mutations={mutations} frameShifts={frameShifts}
       containerWidth={1200} {...props} />
    );
    // The first bar is that of the DRMs
    return [...container.querySelectorAll('rect')];
  }

  test.each([
    [0, 'A1B'],
    [2, 'Stop Codon: A3*'],
    [3, 'Unsequenced region: A4X'],
    [4, 'Frameshift Insertion:\u00a0PR6ins1bp'],
    [5, 'Frameshift Deletion:\u00a0PR7del1bp']
  ])('bar %i shows %s', (index, text) => {
    // Other, Problem (frame shifts first), Unsequenced
    const order = [0, 1, 4, 5, 2, 3];
    const bar = renderChart()[order[index]];
    fireEvent.mouseMove(bar);
    expect(document.body.textContent).toContain(text);
    fireEvent.mouseLeave(bar);
    expect(document.body.textContent).not.toContain(text);
  });

  test('has no tooltip for other mutations', () => {
    fireEvent.mouseMove(renderChart()[1]);
    expect(document.body.textContent).not.toContain('A2C');
  });

  test('is blank without mutations', () => {
    expect(renderChart({mutations: [], frameShifts: undefined}))
      .toHaveLength(0);
    expect(screen.getByText('PR')).toBeTruthy();
  });

  test('works without tooltip handlers', () => {
    const {container} = render(
      <PlainChart
       firstAA={20} lastAA={200} gene={{name: 'RT', length: 560}}
       mutations={mutations} containerWidth={1200} />
    );
    const bar = container.querySelector('rect')!;
    fireEvent.mouseMove(bar);
    fireEvent.mouseLeave(bar);
    expect(container.textContent).not.toContain('A1B');
    expect(container.textContent).toContain('200');
  });
});

// This never returned
test('draws the axis of a short region', () => {
  const {container} = render(
    <GeneChart
     firstAA={1} lastAA={30} gene={{name: 'S', length: 1273}}
     mutations={[]} frameShifts={[]} containerWidth={1200} />
  );
  expect(container.querySelector('svg')).not.toBeNull();
});
