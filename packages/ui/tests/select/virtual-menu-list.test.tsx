import {render, screen, fireEvent} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';

import Select from '../../src/select';

const makeOptions = (count: number) => Array.from({length: count}, (_, idx) => ({
  value: `${idx}`, label: `Option ${idx}`
}));

describe('Select with many options', () => {
  it('renders all options of a short list', () => {
    render(
      <Select
        name="s" options={makeOptions(100)} menuIsOpen onChange={vi.fn()}
      />
    );
    expect(screen.getAllByRole('option')).toHaveLength(100);
  });

  it('only renders the visible options of a long list', () => {
    const onChange = vi.fn();
    render(
      <Select name="s" options={makeOptions(5000)} onChange={onChange} />
    );
    const input = screen.getByRole('combobox');
    fireEvent.keyDown(input, {key: 'ArrowDown'});
    expect(screen.getAllByRole('option').length).toBeLessThan(30);
    expect(screen.getByText('Option 0')).toBeInTheDocument();
    expect(screen.queryByText('Option 4999')).toBeNull();

    // The keyboard gets to options that were not rendered before
    fireEvent.keyDown(input, {key: 'End'});
    fireEvent.click(screen.getByText('Option 4999'));
    expect(onChange.mock.calls[0][0]).toEqual(
      {value: '4999', label: 'Option 4999'}
    );
  });

  it('renders other options after scrolling', () => {
    render(
      <Select
        name="s" options={makeOptions(5000)} menuIsOpen onChange={vi.fn()}
      />
    );
    const listbox = screen.getByRole('listbox');
    fireEvent.scroll(listbox, {target: {scrollTop: 36 * 1000}});
    expect(screen.getByText('Option 1000')).toBeInTheDocument();
    expect(screen.queryByText('Option 0')).toBeNull();
  });

  it('takes the height of the options', () => {
    render(
      <Select
        name="s" options={makeOptions(5000)} menuIsOpen onChange={vi.fn()}
        optionHeight={20}
      />
    );
    const listbox = screen.getByRole('listbox');
    fireEvent.scroll(listbox, {target: {scrollTop: 20 * 1000}});
    expect(screen.getByText('Option 1000').parentElement)
      .toHaveStyle({top: '20000px', height: '20px'});
  });

  it('scrolls to the focused option of a menu that is made lower', () => {
    const clientHeight = vi.spyOn(Element.prototype, 'clientHeight', 'get')
      .mockReturnValue(200);
    render(
      <Select name="s" options={makeOptions(5000)} onChange={vi.fn()} />
    );
    const input = screen.getByRole('combobox');
    fireEvent.keyDown(input, {key: 'ArrowDown'});
    fireEvent.keyDown(input, {key: 'End'});
    expect(screen.getByRole('listbox').scrollTop).toBe(36 * 5000 - 200);
    clientHeight.mockRestore();
  });

  it('says when nothing matches', () => {
    render(
      <Select name="s" options={makeOptions(200)} onChange={vi.fn()} />
    );
    fireEvent.change(screen.getByRole('combobox'), {target: {value: 'zzz'}});
    expect(screen.getByText('No options')).toBeInTheDocument();
  });

  it('asks if an option may be created', () => {
    render(
      <Select
        name="s" options={[]} allowCreate onChange={vi.fn()}
        isValidNewOption={input => input.includes(',')}
      />
    );
    const input = screen.getByRole('combobox');
    fireEvent.change(input, {target: {value: 'Doe'}});
    expect(screen.queryByRole('option')).toBeNull();
    fireEvent.change(input, {target: {value: 'Doe, J'}});
    expect(screen.getByRole('option')).toHaveTextContent('Create option "Doe, J"');
  });
});
