import {fireEvent, render, renderHook, screen} from '@testing-library/react';
import {vi} from 'vitest';

// Mock seq-summary component to avoid JSX parsing issues in dependencies
vi.mock('../../../src/report/seq-summary', () => ({
  default: () => null,
  MinPositionReads: () => null,
  MaxMixtureRate: () => null,
  MinPrevalence: () => null
}));

import useOutputOptions from '../../../src/analyze-forms/sequence-reads-input-form/use-output-options';

it('initializes with default option', () => {
  const {result} = renderHook(() => useOutputOptions({outputOptions: {}}));
  expect(result.current.outputOption.name).toBe('__default');
  expect(result.current.outputOptions.__default.label).toBe('HTML');
});

function Form({outputOptions}: Parameters<typeof useOutputOptions>[0]) {
  const {outputOption, outputOptionElement} = useOutputOptions({outputOptions}) as any;
  return <>
    {outputOptionElement}
    <output>
      {outputOption.name}:{[...outputOption.children ?? []].sort().join()}
    </output>
  </>;
}

const outputOptions = {
  csv: {label: 'Machine-readable', children: ['CSV', 'JSON'], defaultChildren: [0]},
  printable: {label: 'Printable'}
} as any;

const selected = () => screen.getByRole('status').textContent;

it('selects an output and parts of it', () => {
  render(<Form outputOptions={outputOptions} />);
  expect(selected()).toBe('__default:');
  fireEvent.click(screen.getByText('Machine-readable'));
  expect(selected()).toBe('csv:0');
  fireEvent.click(screen.getByText('JSON'));
  expect(selected()).toBe('csv:0,1');
  fireEvent.click(screen.getByText('CSV'));
  expect(selected()).toBe('csv:1');
  fireEvent.click(screen.getByText('Printable'));
  expect(selected()).toBe('printable:');
  expect(screen.queryByText('JSON')).toBeNull();
});

it('shows nothing without a choice', () => {
  render(<Form />);
  expect(screen.queryByRole('radio')).toBeNull();
});
