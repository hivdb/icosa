import React from 'react';
import {createEvent, fireEvent, render, screen} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import '@testing-library/jest-dom/vitest';

import TagsInput from '../../src/mutations-input/tags-input';

function setup(initial: string[] = []) {
  const onChange = vi.fn();
  function Wrapper() {
    const [value, setValue] = React.useState(initial);
    return (
      <TagsInput
        value={value}
        onChange={tags => {
          onChange(tags);
          setValue(tags);
        }}
        addKeys={[13, 32, 188]}
        pasteSplit={data => data.split(/[\s,]+/)}
        renderTag={({key, tag, onRemove}) => (
          <button key={key} onClick={() => onRemove(key)}>{tag}</button>
        )}
        className="tags"
        focusedClassName="focused"
      />
    );
  }
  const {container} = render(<Wrapper />);
  return {
    onChange,
    root: container.firstElementChild!,
    input: screen.getByRole('textbox') as HTMLInputElement
  };
}

/** Presses a key. Returns whether its default action was prevented. */
function press(input: HTMLElement, keyCode: number) {
  return !fireEvent.keyDown(input, {keyCode});
}

describe('TagsInput', () => {
  it.each([13, 32, 188])('adds a tag with key %i', keyCode => {
    const {input, onChange} = setup(['A1C']);
    fireEvent.change(input, {target: {value: 'M184V'}});
    expect(press(input, keyCode)).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['A1C', 'M184V']);
    expect(input).toHaveValue('');
  });

  it('adds nothing for empty text and does not submit the form', () => {
    const {input, onChange} = setup();
    expect(press(input, 13)).toBe(true);
    expect(press(input, 32)).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes the last tag with backspace only when the text is empty', () => {
    const {input, onChange} = setup(['A', 'B']);
    fireEvent.change(input, {target: {value: 'x'}});
    press(input, 8);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(input, {target: {value: ''}});
    press(input, 8);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['A']);
  });

  it('removes a chosen tag', () => {
    const {onChange} = setup(['A', 'B', 'C']);
    fireEvent.click(screen.getByText('B'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['A', 'C']);
  });

  it('splits pasted text', () => {
    const {input, onChange} = setup(['A']);
    const event = createEvent.paste(input, {
      clipboardData: {getData: () => 'B, C D'}
    });
    fireEvent(input, event);
    expect(event.defaultPrevented).toBe(true);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['A', 'B', 'C', 'D']);
  });

  it('removes the spaces around a tag', () => {
    const {input, onChange} = setup(['M184V']);
    fireEvent.change(input, {target: {value: ' K65R '}});
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['M184V', 'K65R']);
  });

  it('ignores blank tags', () => {
    const {input, onChange} = setup(['A']);
    fireEvent(input, createEvent.paste(input, {
      clipboardData: {getData: () => ' B, '}
    }));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['A', 'B']);
    fireEvent.change(input, {target: {value: ' '}});
    fireEvent.blur(input);
    expect(onChange).toHaveBeenCalledOnce();
    expect(input).toHaveValue('');
  });

  it('adds the typed text when the input loses focus', () => {
    const {input, root, onChange} = setup();
    fireEvent.focus(input);
    expect(root).toHaveClass('tags', 'focused');
    fireEvent.change(input, {target: {value: 'K65R'}});
    fireEvent.blur(input);
    expect(root).not.toHaveClass('focused');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(['K65R']);
  });

  it('focuses the input when the box is clicked', () => {
    const {input, root} = setup(['A']);
    fireEvent.click(root);
    expect(input).toHaveFocus();
  });
});
