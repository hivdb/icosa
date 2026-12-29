import {render, screen, fireEvent} from '@testing-library/react';
import {describe, it, expect, vi} from 'vitest';
import '@testing-library/jest-dom';
import React from 'react';

import {
  DateInput, ReadOnlyInput, SelectInput, TextArea, TextInput
} from '../src';

describe('TextInput', () => {
  it('is labelled by its name', () => {
    const onChange = vi.fn();
    render(<TextInput name="labName" value="a" onChange={onChange} />);
    const input = screen.getByLabelText('Lab name:');
    expect(input).toHaveAttribute('name', 'labName');
    fireEvent.change(input, {target: {value: 'ab'}});
    expect(onChange).toHaveBeenCalledWith('ab');
  });

  it('does not submit the form with the enter key', () => {
    const {rerender} = render(<TextInput name="a" />);
    const press = () => fireEvent.keyDown(
      screen.getByLabelText('A:'), {key: 'Enter'}
    );
    expect(press()).toBe(false);
    rerender(<TextInput name="a" preventEnterSubmitting={false} />);
    expect(press()).toBe(true);
  });

  it('shows a saved value until it is edited', () => {
    render(<TextInput name="a" value="saved" editableByDefault={false} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(screen.getByText('(edit)'));
    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    expect(input).toHaveValue('saved');
    fireEvent.blur(input);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.doubleClick(screen.getByText('saved'));
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('never becomes editable when it is read-only', () => {
    render(<TextInput name="a" readOnly />);
    fireEvent.doubleClick(screen.getByText('Unknown'));
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.queryByText('(edit)')).toBeNull();
  });

  it('shows messages', () => {
    render(
      <TextInput
        name="a" messages={[
          {level: 'error', text: 'Required.'}, {level: 'info', text: 'Hint.'}
        ]}
      />
    );
    expect(screen.getAllByRole('listitem').map(item => item.textContent))
      .toEqual(['Error: Required.', 'Hint.']);
  });
});

describe('TextInput of several parts', () => {
  function Fullname({initial = '', ...props}: {
    initial?: string; onChange?: (value: string) => void;
    editableByDefault?: boolean;
  }) {
    const [value, setValue] = React.useState(initial);
    return (
      <TextInput
        {...props}
        name="fullname" placeholder={['Lastname', 'Firstname']}
        value={value}
        onChange={newValue => {
          setValue(newValue);
          props.onChange?.(newValue);
        }}
      />
    );
  }

  const getParts = () => screen.getAllByRole('textbox');
  const type = (elem: HTMLElement, text: string) => {
    elem.textContent = text;
    fireEvent.input(elem);
  };
  const setCaret = (elem: HTMLElement, offset: number) => {
    elem.focus();
    window.getSelection()!.collapse(elem.firstChild ?? elem, offset);
  };

  it('joins the parts', () => {
    const onChange = vi.fn();
    render(<Fullname initial="Doe, Jane" onChange={onChange} />);
    const [last, first] = getParts();
    expect(last).toHaveTextContent('Doe');
    expect(first).toHaveTextContent('Jane');
    type(first, 'June');
    expect(onChange).toHaveBeenLastCalledWith('Doe, June');
  });

  it('spreads a pasted value over the empty parts', () => {
    const onChange = vi.fn();
    render(<Fullname onChange={onChange} />);
    const [last, first] = getParts();
    type(last, 'Doe, Jane');
    expect(onChange).toHaveBeenLastCalledWith('Doe, Jane');
    expect(last).toHaveTextContent('Doe');
    expect(first).toHaveTextContent('Jane');
    type(last, 'Roe, Mary');
    expect(onChange).toHaveBeenLastCalledWith('Roe, Jane');
  });

  it('shows everything of a value with more parts', () => {
    render(<Fullname initial="Doe, Jane, Jr" />);
    expect(getParts()[1]).toHaveTextContent('Jane, Jr');
  });

  it('moves between the parts with the keyboard', () => {
    render(<Fullname initial="Doe, Jane" />);
    const [last, first] = getParts();
    setCaret(last, 1);
    expect(fireEvent.keyDown(last, {key: 'ArrowRight'})).toBe(true);
    fireEvent.keyDown(last, {key: ','});
    expect(first).toHaveFocus();
    setCaret(first, 0);
    fireEvent.keyDown(first, {key: 'ArrowLeft'});
    expect(last).toHaveFocus();
    expect(window.getSelection()!.isCollapsed).toBe(true);
    fireEvent.keyDown(last, {key: 'End'});
    expect(first).toHaveFocus();
    fireEvent.keyDown(first, {key: 'Home'});
    expect(last).toHaveFocus();
    setCaret(last, 3);
    fireEvent.keyDown(last, {key: 'ArrowRight'});
    expect(first).toHaveFocus();
    type(first, '');
    fireEvent.keyDown(first, {key: 'Backspace'});
    expect(last).toHaveFocus();
    expect(fireEvent.keyDown(last, {key: 'Enter'})).toBe(false);
  });

  it('focuses the last part after a click next to the text', () => {
    render(<Fullname />);
    fireEvent.click(screen.getByRole('group'));
    expect(getParts()[1]).toHaveFocus();
  });

  it('stays open while the focus moves inside', () => {
    render(<Fullname initial="Doe, Jane" editableByDefault={false} />);
    fireEvent.click(screen.getByText('(edit)'));
    const [last, first] = getParts();
    expect(last).toHaveFocus();
    fireEvent.blur(last, {relatedTarget: first});
    expect(getParts()).toHaveLength(2);
    fireEvent.blur(first, {relatedTarget: null});
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Doe, Jane')).toBeInTheDocument();
  });
});

describe('TextArea', () => {
  it('edits a text', () => {
    const onChange = vi.fn();
    render(
      <TextArea name="notes" editableByDefault={false} onChange={onChange} />
    );
    expect(screen.getByText('(empty)')).toBeInTheDocument();
    fireEvent.click(screen.getByText('(edit)'));
    const input = screen.getByLabelText('Notes:');
    fireEvent.change(input, {target: {value: 'a\nb'}});
    expect(onChange).toHaveBeenCalledWith('a\nb');
    fireEvent.blur(input);
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});

describe('DateInput', () => {
  it.each(['06/18/1987', '6/18/1987', '06181987', '1987-6-18'])(
    'reads %s', text => {
      const onChange = vi.fn();
      render(<DateInput name="birthday" label="DOB" onChange={onChange} />);
      fireEvent.change(screen.getByLabelText('DOB:'), {target: {value: text}});
      const date: Date = onChange.mock.lastCall![0];
      expect(date.toDateString()).toBe('Thu Jun 18 1987');
    }
  );

  it('does not take days in the future by default', () => {
    const onChange = vi.fn();
    render(<DateInput name="date" onChange={onChange} />);
    const nextYear = new Date().getFullYear() + 1;
    fireEvent.change(
      screen.getByLabelText('Date:'), {target: {value: `06/18/${nextYear}`}}
    );
    expect(onChange.mock.calls.filter(([date]) => date)).toEqual([]);
  });

  it('shows a saved day', () => {
    const {rerender} = render(
      <DateInput
        name="date" value={new Date(2017, 5, 1)} editableByDefault={false}
      />
    );
    expect(screen.getByText('06/01/2017')).toBeInTheDocument();
    rerender(<DateInput name="date" value={null} editableByDefault={false} />);
    expect(screen.getByText('Unknown')).toBeInTheDocument();
    fireEvent.click(screen.getByText('(edit)'));
    expect(screen.getByLabelText('Date:')).toHaveFocus();
  });
});

describe('SelectInput', () => {
  const options = [
    {value: '1', label: 'Doe, Jane'},
    {value: '2', label: 'Roe, Mary', isDisabled: true},
    {value: '3', label: 'Poe, Jane'}
  ];
  const getOptions = () => (
    screen.queryAllByRole('option').map(option => option.textContent)
  );
  const type = (text: string) => fireEvent.change(
    screen.getByLabelText('Physician:'), {target: {value: text}}
  );

  it('selects and clears an option', () => {
    const onChange = vi.fn();
    render(
      <SelectInput
        name="physician" options={options} value="1" onChange={onChange}
      />
    );
    const input = screen.getByLabelText('Physician:');
    fireEvent.keyDown(input, {key: 'ArrowDown'});
    fireEvent.click(screen.getByText('Roe, Mary'));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Poe, Jane'));
    expect(onChange).toHaveBeenLastCalledWith(options[2]);
    fireEvent.keyDown(input, {key: 'Backspace'});
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('finds options by its own rule and offers new ones first', () => {
    const onCreate = vi.fn();
    render(
      <SelectInput
        name="physicianId" label="Physician" options={options}
        allowCreate onCreate={onCreate}
        filterOption={(option, input) => (
          option.label.toLowerCase().startsWith(input.toLowerCase())
        )}
        isValidNewOption={input => input.includes(',')}
      />
    );
    type('j');
    expect(getOptions()).toEqual([]);
    type('doe, JANE');
    expect(getOptions()).toEqual(['Doe, Jane']);
    type('doe, jan');
    expect(getOptions()).toEqual(['Create physician "doe, jan"', 'Doe, Jane']);
    fireEvent.click(screen.getByText('Create physician "doe, jan"'));
    expect(onCreate).toHaveBeenCalledWith({label: 'doe, jan'});
  });

  it('shows the label of a saved value', () => {
    render(
      <SelectInput
        name="physician" options={options} value="1" editableByDefault={false}
      />
    );
    expect(screen.getByText('Doe, Jane')).toBeInTheDocument();
    fireEvent.click(screen.getByText('(edit)'));
    const input = screen.getByRole('combobox');
    expect(input).toHaveFocus();
    fireEvent.blur(input);
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});

describe('ReadOnlyInput', () => {
  it('shows a value, children or the placeholder', () => {
    const {rerender} = render(<ReadOnlyInput name="mrn" value="123" />);
    expect(screen.getByText('123')).toBeInTheDocument();
    rerender(<ReadOnlyInput name="mrn" value="123"><b>45</b></ReadOnlyInput>);
    expect(screen.getByText('45')).toBeInTheDocument();
    rerender(<ReadOnlyInput name="mrn" />);
    expect(screen.getByText('Not available')).toBeInTheDocument();
  });
});
