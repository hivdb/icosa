/**
 * Input that turns typed or pasted text into tags. Ported from react-tagsinput
 * 3.20.3, which is no longer maintained. Only the features used by
 * `mutations-tagsinput` are kept, with the same behavior.
 *
 * The MIT License
 * Copyright (c) 2015 Ola Holmström
 */
import React from 'react';
import classNames from 'classnames';

const BACKSPACE = 8;
const ENTER = 13;

export interface RenderTagProps {
  key: number;
  tag: string;
  className?: string;
  classNameRemove?: string;
  onRemove: (index: number) => void;
}

export interface TagsInputProps {
  value: string[];
  onChange: (value: string[]) => void;
  /** Key codes that turn the typed text into a tag. */
  addKeys: number[];
  /** Splits pasted text into tags. */
  pasteSplit: (data: string) => string[];
  renderTag: (props: RenderTagProps) => React.ReactNode;
  tagProps?: {className?: string; classNameRemove?: string};
  inputProps?: React.InputHTMLAttributes<HTMLInputElement>;
  className?: string;
  focusedClassName?: string;
}

export default function TagsInput({
  value,
  onChange,
  addKeys,
  pasteSplit,
  renderTag,
  tagProps,
  inputProps,
  className,
  focusedClassName
}: TagsInputProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [text, setText] = React.useState('');
  const [isFocused, setIsFocused] = React.useState(false);

  const addTags = (tags: string[]) => {
    if (tags.length > 0) {
      onChange([...value, ...tags]);
    }
    setText('');
  };

  const removeTag = (index: number) => {
    if (index > -1 && index < value.length) {
      onChange(value.filter((_, idx) => idx !== index));
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    // `keyCode` is 229 while an input method is composing text, so that its
    // Enter and space keys do not add tags.
    const {keyCode} = event;
    if (addKeys.includes(keyCode)) {
      if (text !== '') {
        addTags([text]);
        event.preventDefault();
      }
      else if (keyCode === ENTER) {
        // do not submit the form
        event.preventDefault();
      }
    }
    if (keyCode === BACKSPACE && value.length > 0 && text === '') {
      event.preventDefault();
      removeTag(value.length - 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    addTags(pasteSplit(event.clipboardData.getData('text/plain')));
  };

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    if (event.target.value) {
      addTags([event.target.value]);
    }
  };

  const handleClick = (event: React.MouseEvent) => {
    const target = event.target as Element;
    const container = containerRef.current;
    if (target === container || target.parentElement === container) {
      inputRef.current?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className={classNames(className, isFocused && focusedClassName)}
    >
      <span>
        {value.map((tag, index) => renderTag({
          key: index,
          tag,
          onRemove: removeTag,
          ...tagProps
        }))}
        <input
          type="text"
          {...inputProps}
          ref={inputRef}
          value={text}
          onChange={event => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
        />
      </span>
    </div>
  );
}
