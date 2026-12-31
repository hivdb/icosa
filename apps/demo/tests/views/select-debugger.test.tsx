import {fireEvent, render, screen, within} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import SelectDebugger from '../../src/views/select-debugger';

/** The part of the page with a heading */
const section = (title: RegExp) => (
  screen.getByRole('heading', {name: title}).parentElement!
);
const selected = (part: HTMLElement) => (
  within(part).getByText('Selected:').parentElement!.textContent
);

function search(part: HTMLElement, text: string) {
  const [input] = within(part).getAllByRole('combobox');
  fireEvent.change(input, {target: {value: text}});
  return input;
}

const enter = (input: HTMLElement) => (
  fireEvent.keyDown(input, {key: 'Enter', keyCode: 13})
);

describe('SelectDebugger', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [/^1\./, 'K65R', '{"label":"K65R","value":"k65r"}'],
    [/^3\./, 'K65R', '{"label":"K65R","value":"k65r"}'],
    [/^5\./, 'Mutation 150', '{"label":"Mutation 150","value":"mut150"}'],
    [/^6\./, 'K65R', '{"label":"K65R","value":"k65r"}'],
    [/^7\./, 'Sequence_3', '{"label":"3. Sequence_3","value":"seq3"}'],
    [/^8\./, 'Side', '{"label":"Side View","value":"side"}'],
    [/^9\./, '9.4', '9.4']
  ])('selects an option in %s', (title, text, expected) => {
    render(<SelectDebugger />);
    const part = section(title);
    expect(selected(part)).toBe('Selected: None');
    enter(search(part, text));
    expect(selected(part)).toContain(expected);
  });

  it.each([/^2\./, /^4\./])('loads the options of %s', async title => {
    render(<SelectDebugger />);
    const part = section(title);
    const input = search(part, 'k65');
    await within(part).findByText('K65R');
    enter(input);
    expect(selected(part)).toContain('"value":"k65r"');
  });

  it.each([
    [/^3\./, 'Create mutation "New"'], [/^6\./, 'Add new gene: New']
  ])('creates an option in %s', (title, prompt) => {
    const alert = vi.fn();
    vi.stubGlobal('alert', alert);
    render(<SelectDebugger />);
    const part = section(title);
    search(part, 'New');
    fireEvent.click(within(part).getByText(prompt));
    expect(alert).toHaveBeenCalledWith('Created new option: New');
  });

  it('suggests mutations', () => {
    render(<SelectDebugger />);
    const part = section(/^10\./);
    fireEvent.keyDown(within(part).getByLabelText('184'), {key: 'ArrowDown'});
    fireEvent.click(within(part).getByRole('option', {name: 'V'}));
    expect(selected(part)).toContain('"value":"RT:M184V"');
  });
});
