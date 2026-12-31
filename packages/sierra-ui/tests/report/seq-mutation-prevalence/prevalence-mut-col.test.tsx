import {render} from '@testing-library/react';
import {expect, it} from 'vitest';

import PrevalenceMutCol from
  '../../../src/report/seq-mutation-prevalence/prevalence-mut-col';
import type {PrevalenceRow} from
  '../../../src/report/seq-mutation-prevalence/types';

const text = (mutation: string, row: object) => render(
  <PrevalenceMutCol mutation={mutation} row={row as PrevalenceRow} />
).container.textContent;

it.each([
  ['M184V', 'M184V'],
  ['T215TF', 'T215TF'],
  ['T69Insertion', 'T69ins'],
  ['T69Deletion', 'T69del'],
  ['T69-', 'T69del'],
  ['T69S_SS', 'T69ins'],
  // The other amino acids are in lines of their own
  ['T215FY', 'T215F    Y'],
  ['T215TFY', 'T215TF    Y']
])('shows %s as %s', (mutation, expected) => {
  expect(text(mutation, {children: []})).toBe(expected);
  expect(text(mutation, {children: [], showChildren: true})).toBe(expected);
});

it('aligns the amino acids of the other rows', () => {
  expect(text('M184I', {})).toBe('    I');
});

it('does not fail without a mutation', () => {
  expect(text('', {})).toBe('  ');
});
