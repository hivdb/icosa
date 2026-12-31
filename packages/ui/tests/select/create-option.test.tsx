import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

import Select from '../../src/select';
import type {SelectProps} from '../../src/select/types';

const options = [
  {label: 'M184V', value: 'm184v'},
  {label: 'K65R', value: 'k65r'}
];

function type(text: string, props: Partial<SelectProps>) {
  const onChange = vi.fn();
  render(
    <Select
      name="mutation"
      options={options}
      onChange={onChange}
      {...props}
    />
  );
  const input = screen.getByRole('combobox');
  fireEvent.change(input, {target: {value: text}});
  return {input, onChange};
}

describe('new options', () => {
  it('are created from the text', () => {
    const onCreate = vi.fn();
    const {input, onChange} = type('L74V', {
      allowCreate: true, onCreate, label: 'Mutation'
    });
    expect(screen.getByText('Create mutation "L74V"')).toBeTruthy();
    fireEvent.keyDown(input, {key: 'Enter', keyCode: 13});
    expect(onCreate).toHaveBeenCalledWith({label: 'L74V'});
    expect(onChange).not.toHaveBeenCalled();
  });

  it('do not need a handler or a label', () => {
    const {input, onChange} = type('L74V', {allowCreate: true});
    fireEvent.click(screen.getByText('Create option "L74V"'));
    expect(input).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    [(text: string) => `Add ${text}`, 'Add L74V'],
    [(text: string) => ({label: text, prompt: `New: ${text}`}), 'New: L74V'],
    [(text: string) => ({label: `Label ${text}`}), 'Label L74V']
  ])('can have another prompt', (promptTextCreator, prompt) => {
    type('L74V', {
      allowCreate: true,
      promptTextCreator: promptTextCreator as SelectProps['promptTextCreator']
    });
    expect(screen.getByText(prompt)).toBeTruthy();
  });

  it('are not offered for blank text', () => {
    type('  ', {allowCreate: true});
    expect(screen.queryByText(/^Create/)).toBeNull();
  });

  it('are not offered unless allowed', () => {
    type('L74V', {});
    expect(screen.getByText('No options')).toBeTruthy();
  });
});
