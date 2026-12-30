import React from 'react';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

import PrimerLocationInput from
  '../../../src/ngs2codfreq/options-form/primer-location-input';
import PrimerSequenceInput from
  '../../../src/ngs2codfreq/options-form/primer-sequence-input';

vi.mock('../../../src/config-context', () => ({
  default: {use: () => [{refSequenceName: 'HXB2', cmsStages: {}}, false]}
}));
vi.mock('@hivdb/cms', () => ({useCMS: () => [undefined, false]}));

/** Renders a field that keeps its value, and returns the current one */
function renderField(Field: React.ComponentType<any>) {
  let current: any[] = [];
  function Form() {
    const [value, setValue] = React.useState<any[]>([]);
    current = value;
    return <Field
     name="primers"
     value={value}
     onChange={(_name: string, value: any[]) => setValue(value)} />;
  }
  render(<Form />);
  return () => current;
}

function upload(...files: File[]) {
  fireEvent.change(
    document.querySelector('input[type=file]')!, {target: {files}}
  );
}

const image = new File(['x'], 'x.png', {type: 'image/png'});

function expectReset(value: () => any[]) {
  const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
  const button = screen.getByRole('button', {name: 'Reset'});
  fireEvent.click(button);
  expect(value()).not.toEqual([]);
  confirm.mockReturnValue(true);
  fireEvent.click(button);
  expect(value()).toEqual([]);
  expect(button).toBeDisabled();
  confirm.mockRestore();
}

it('reads the locations of primers from BED files', async () => {
  const value = renderField(PrimerLocationInput);
  upload(image, new File([
    'track name=primers\n' +
    'K03455\t10\t30\tgag_1\t60\t-\n' +
    'K03455\t40\t60\tpol_Right\t60\n' +
    'K03455\t70\t90\tpol_fwd\t60\t.\n' +
    'K03455\t95\t99\tenv\n'
  ], 'primers.bed'));
  await waitFor(() => expect(value()).toHaveLength(4));
  const primer = {region: 'HXB2', score: 60};
  expect(value()).toEqual([
    {...primer, idx: 0, start: 10, end: 30, name: 'gag_1', strand: '-'},
    {...primer, idx: 1, start: 40, end: 60, name: 'pol_Right', strand: '-'},
    {...primer, idx: 2, start: 70, end: 90, name: 'pol_fwd', strand: '+'},
    {...primer, idx: 3, start: 95, end: 99, name: 'env', strand: '+'}
  ]);
  expectReset(value);
});

it('reads the sequences of primers from FASTA files', async () => {
  const value = renderField(PrimerSequenceInput);
  upload(image, new File([
    '>gag forward\nACGT\n>gag reverse\nTTGG\n>other\nCCAA\n'
  ], 'primers.fasta'));
  await waitFor(() => expect(value()).toHaveLength(3));
  expect(value()).toEqual([
    {idx: 0, header: 'gag forward', sequence: 'ACGT', type: 'five-end'},
    {idx: 1, header: 'gag reverse', sequence: 'TTGG', type: 'three-end'},
    {idx: 2, header: 'other', sequence: 'CCAA', type: 'both-end'}
  ]);
  expectReset(value);
});
