import React from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom/vitest';

import Dropdown from '../../../../src/components/dropdown';

const options = [
  {value: 'a', label: 'Option A'},
  {value: 'b', label: 'Option B'}
];

const open = (text: string) => fireEvent.mouseDown(screen.getByText(text));

describe('Dropdown', () => {
  it('opens, selects an option and closes', () => {
    const onChange = vi.fn();
    render(<Dropdown options={options} placeholder="Pick" onChange={onChange} />);
    expect(screen.queryByRole('option')).toBeNull();
    open('Pick');
    fireEvent.mouseDown(screen.getByText('Option B'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(options[1]);
    expect(screen.queryByRole('option')).toBeNull();
    // the choice stays displayed without a `value` property
    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('follows the value property', () => {
    const {rerender} = render(<Dropdown options={options} value="a" />);
    expect(screen.getByText('Option A')).toHaveClass('is-selected');
    rerender(<Dropdown options={options} value="b" />);
    expect(screen.getByText('Option B')).toBeInTheDocument();
    rerender(<Dropdown options={options} placeholder="Pick" />);
    expect(screen.getByText('Pick')).not.toHaveClass('is-selected');
  });

  it('marks the selected option in the menu', () => {
    render(<Dropdown options={options} value="b" />);
    open('Option B');
    const [first, second] = screen.getAllByRole('option');
    expect(first).toHaveAttribute('aria-selected', 'false');
    expect(second).toHaveClass('Dropdown-option', 'is-selected');
  });

  it('closes when another part of the page is clicked', () => {
    render(<Dropdown options={options} value="a" />);
    open('Option A');
    fireEvent.click(document.body);
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('ignores other mouse buttons and a disabled control', () => {
    const {rerender} = render(<Dropdown options={options} value="a" />);
    fireEvent.mouseDown(screen.getByText('Option A'), {button: 2});
    expect(screen.queryByRole('option')).toBeNull();
    rerender(<Dropdown options={options} value="a" disabled />);
    open('Option A');
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('displays a message for an empty menu', () => {
    render(<Dropdown options={[]} placeholder="Pick" />);
    open('Pick');
    expect(screen.getByText('No options found')).toBeInTheDocument();
  });
});
