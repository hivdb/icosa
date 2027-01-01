import {act, render, screen, fireEvent} from '@testing-library/react';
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

  it('goes on from the end of the previous part', () => {
    render(<Fullname initial="Doe, " />);
    const [last, first] = getParts();
    for (const key of ['ArrowLeft', 'Backspace']) {
      first.focus();
      window.getSelection()!.collapse(first, 0);
      fireEvent.keyDown(first, {key});
      expect(last).toHaveFocus();
      fireEvent.keyDown(last, {key: 'ArrowRight'});
      expect(first).toHaveFocus();
    }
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

describe('calendar of DateInput', () => {
  function Birthday(props: {editableByDefault?: boolean}) {
    const [value, setValue] = React.useState<Date | null>(null);
    return (
      <DateInput
        {...props}
        name="birthday" label="DOB" openToDate={new Date(1990, 0, 1)}
        value={value} onChange={setValue}
      />
    );
  }
  const getMonth = () => (
    document.querySelector('.react-datepicker__current-month')?.textContent
  );
  // The picker moves the focus in timers and animation frames
  const wait = () => act(
    () => new Promise(resolve => setTimeout(resolve, 50))
  );

  it('opens at the month of the value', async () => {
    render(<Birthday />);
    const input = screen.getByLabelText('DOB:');
    act(() => input.focus());
    expect(getMonth()).toBe('January 1990');
    fireEvent.change(input, {target: {value: '03/22/1973'}});
    fireEvent.keyDown(input, {key: 'Escape'});
    await wait();
    expect(getMonth()).toBeUndefined();
    fireEvent.click(input);
    expect(getMonth()).toBe('March 1973');
  });

  it.each(['Enter', 'Escape'])(
    'keeps the focus after the %s key', async key => {
      render(<Birthday />);
      const input = screen.getByLabelText('DOB:');
      act(() => input.focus());
      fireEvent.change(input, {target: {value: '03/22/1973'}});
      fireEvent.keyDown(input, {key});
      await wait();
      expect(getMonth()).toBeUndefined();
      expect(input).toHaveFocus();
      expect(input).toHaveValue('03/22/1973');
    }
  );

  it('focuses the input again after a day was selected', async () => {
    render(<Birthday editableByDefault={false} />);
    fireEvent.click(screen.getByText('(edit)'));
    const day = screen.getByRole('gridcell', {name: /January 15th, 1990/});
    act(() => day.focus());
    await wait();
    fireEvent.click(day);
    await wait();
    expect(screen.getByLabelText('DOB:')).toHaveFocus();
    expect(screen.getByLabelText('DOB:')).toHaveValue('01/15/1990');
    fireEvent.blur(screen.getByLabelText('DOB:'));
    await wait();
    expect(screen.queryByLabelText('DOB:')).toBeNull();
    expect(screen.getByText('01/15/1990')).toBeInTheDocument();
  });

  it('keeps what is not a day, but not the previous day', async () => {
    const onSubmit = vi.fn();
    function Form() {
      const [value, setValue] = React.useState<Date | null>(
        new Date(1973, 2, 22)
      );
      onSubmit.mockImplementation(() => value);
      return (
        <DateInput
          name="birthday" label="DOB" editableByDefault={false}
          value={value} onChange={setValue}
        />
      );
    }
    render(<Form />);
    fireEvent.click(screen.getByText('(edit)'));
    const input = screen.getByLabelText('DOB:');
    const enter = async (text: string) => {
      fireEvent.change(input, {target: {value: text}});
      fireEvent.keyDown(input, {key: 'Escape'});
      await wait();
      expect(input).toHaveValue(text);
      fireEvent.blur(input);
      await wait();
    };
    for (const text of ['02/30/1973', '03/22/197', '03/22/2999', 'abc']) {
      await enter(text);
      expect(input).toHaveValue(text);
      expect(screen.getByText(/not valid or out of range/)).toBeInTheDocument();
      expect(onSubmit()).toBeNull();
    }
    // The same day as before is accepted again
    await enter('3/22/1973');
    expect(screen.getByText('03/22/1973')).toBeInTheDocument();
    expect(screen.queryByText(/not valid/)).toBeNull();
    expect(onSubmit()).toEqual(new Date(1973, 2, 22));
  });

  it('is emptied by a reset and by another value', async () => {
    const field = (value: Date | null) => (
      <form><DateInput name="day" value={value} /><button type="reset" /></form>
    );
    const {rerender} = render(field(null));
    const input = screen.getByLabelText('Day:');
    const enter = async () => {
      fireEvent.change(input, {target: {value: 'abc'}});
      fireEvent.keyDown(input, {key: 'Escape'});
      await wait();
      fireEvent.blur(input);
      await wait();
      expect(input).toHaveValue('abc');
    };
    await enter();
    fireEvent.click(screen.getByRole('button'));
    expect(input).toHaveValue('');
    await enter();
    rerender(field(new Date(1973, 2, 22)));
    expect(input).toHaveValue('03/22/1973');
    expect(screen.queryByText(/not valid/)).toBeNull();
  });

  it('leaves the focus to another field', async () => {
    render(<><Birthday /><input aria-label="other" /></>);
    const input = screen.getByLabelText('DOB:');
    act(() => input.focus());
    fireEvent.change(input, {target: {value: '03/22/1973'}});
    act(() => screen.getByLabelText('other').focus());
    await wait();
    expect(screen.getByLabelText('other')).toHaveFocus();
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

  it('ignores accents in a search', () => {
    render(
      <SelectInput
        name="physician"
        options={[{value: '1', label: 'M\u00fcller'}, {value: '2', label: 'Roe'}]}
        filterOption={({label}, input) => label.startsWith(input)}
      />
    );
    type('Mul');
    expect(getOptions()).toEqual(['M\u00fcller']);
    type('R\u00f6');
    expect(getOptions()).toEqual(['Roe']);
  });

  it('selects the first option with the enter key', () => {
    const onChange = vi.fn();
    const onCreate = vi.fn();
    render(
      <SelectInput
        name="physician" options={options} allowCreate
        isValidNewOption={input => input.length > 4}
        onChange={onChange} onCreate={onCreate}
      />
    );
    const input = screen.getByLabelText('Physician:');
    type('Doe,');
    type('Doe, J');
    fireEvent.keyDown(input, {key: 'Enter'});
    expect(onCreate).toHaveBeenCalledWith({label: 'Doe, J'});
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(input, {key: 'Escape'});
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('says when nothing matches', () => {
    render(
      <SelectInput
        name="physician" options={options} noOptionsText="Nobody found"
      />
    );
    type('zzz');
    expect(screen.getByText('Nobody found')).toBeInTheDocument();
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
