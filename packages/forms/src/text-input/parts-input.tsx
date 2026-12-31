import React from 'react';

import style from '../style.module.scss';

/** Props of {@link PartsInput} */
export interface PartsInputProps {
  /** Name of the field, the parts add their number. */
  name: string;
  value: string;
  /** What is between the parts. */
  delimiter: string;
  /** Example of each part. */
  placeholders: string[];
  /** Whether to focus the first part. */
  autoFocus: boolean;
  onChange?: (value: string) => void;
  /** Called when none of the parts has the focus any more. */
  onBlur: () => void;
}

/** Focus an element and put the caret after its text */
function moveCaretToEnd(elem: HTMLElement) {
  elem.focus();
  const selection = window.getSelection();
  selection?.selectAllChildren(elem);
  selection?.collapseToEnd();
}

/** Number of characters before the caret, `null` when text is selected. */
function getCaret(elem: HTMLElement): number | null {
  const selection = window.getSelection();
  if (!selection?.isCollapsed || !elem.contains(selection.anchorNode)) {
    return null;
  }
  // The position can refer to the text or to the element around it
  const range = document.createRange();
  range.selectNodeContents(elem);
  range.setEnd(selection.anchorNode!, selection.anchorOffset);
  return range.toString().length;
}

/** The last part gets everything that is left. */
function splitValue(value: string, delimiter: string, count: number) {
  const parts = value ? value.split(delimiter) : [];
  return Array.from({length: count}, (_, idx) => (
    idx === count - 1 ?
      parts.slice(idx).join(delimiter) : parts[idx] ?? ''
  ));
}

/**
 * Text input that consists of parts. It looks like a single input: the parts
 * are as wide as their text, and the keyboard moves between them.
 *
 * @param props - {@link PartsInputProps}
 * @returns The parts with the delimiter in between.
 */
export default function PartsInput({
  name,
  value,
  delimiter,
  placeholders,
  autoFocus,
  onChange,
  onBlur
}: PartsInputProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const elemsRef = React.useRef<(HTMLSpanElement | null)[]>([]);
  const lastIndex = placeholders.length - 1;
  const parts = splitValue(value, delimiter, placeholders.length);

  // The browser changes the text while the user types. To let React do it would
  // move the caret, so only write what differs.
  React.useLayoutEffect(() => {
    for (const [idx, part] of parts.entries()) {
      const elem = elemsRef.current[idx];
      if (elem && elem.textContent !== part) {
        elem.textContent = part;
      }
    }
  });

  React.useEffect(
    () => {
      if (autoFocus) {
        elemsRef.current[0]?.focus();
      }
    },
    [autoFocus]
  );

  const handleInput = (index: number) => (
    evt: React.FormEvent<HTMLSpanElement>
  ) => {
    const text = (evt.currentTarget.textContent ?? '').replace(/\s*\n\s*/g, ' ');
    const newParts = [...parts];
    if (index === lastIndex) {
      newParts[index] = text;
    }
    else {
      // Spread a pasted value over the empty parts that follow
      const [first, ...rest] = text.split(delimiter[0]);
      newParts[index] = first;
      for (
        let idx = index + 1;
        idx <= lastIndex && rest.length > 0 && !newParts[idx];
        idx++
      ) {
        newParts[idx] = (
          idx === lastIndex ? rest.join(delimiter[0]) : rest.shift()!
        ).trim();
      }
    }
    onChange?.(newParts.join(delimiter));
  };

  const handleKeyDown = (index: number) => (
    evt: React.KeyboardEvent<HTMLSpanElement>
  ) => {
    if (evt.nativeEvent.isComposing || evt.ctrlKey || evt.metaKey) {
      return;
    }
    const elems = elemsRef.current;
    const length = evt.currentTarget.textContent?.length ?? 0;
    const caret = getCaret(evt.currentTarget);

    if (evt.key === 'Enter' || (evt.key === ' ' && caret === 0)) {
      evt.preventDefault();
    }
    else if (evt.key === delimiter[0]) {
      evt.preventDefault();
      elems[index + 1]?.focus();
    }
    else if (evt.shiftKey) {
      // Keys that would move the caret select text instead
      return;
    }
    else if (
      index < lastIndex && evt.key === 'ArrowRight' && caret === length
    ) {
      evt.preventDefault();
      elems[index + 1]?.focus();
    }
    else if (index < lastIndex && evt.key === 'End') {
      evt.preventDefault();
      moveCaretToEnd(elems[lastIndex]!);
    }
    else if (
      index > 0 && (
        (evt.key === 'ArrowLeft' && caret === 0) ||
        (evt.key === 'Backspace' && length === 0)
      )
    ) {
      // Without this, backspace also deletes a character of the previous part
      evt.preventDefault();
      moveCaretToEnd(elems[index - 1]!);
    }
    else if (index > 0 && evt.key === 'Home') {
      evt.preventDefault();
      elems[0]?.focus();
    }
  };

  const handleClick = (evt: React.MouseEvent<HTMLDivElement>) => {
    if (evt.target === evt.currentTarget) {
      moveCaretToEnd(elemsRef.current[lastIndex]!);
    }
  };

  const handleBlur = (evt: React.FocusEvent) => {
    if (!containerRef.current?.contains(evt.relatedTarget)) {
      onBlur();
    }
  };

  return (
    <div
      ref={containerRef}
      role="group"
      tabIndex={-1}
      onClick={handleClick}
      onBlur={handleBlur}
      className={style['parts-input']}
    >
      {placeholders.map((placeholder, idx) => {
        const attrs = {name: `${name}${idx}`, placeholder};
        return (
          <React.Fragment key={idx}>
            <span
              {...attrs}
              ref={elem => {
                elemsRef.current[idx] = elem;
              }}
              role="textbox"
              aria-label={placeholder}
              contentEditable="plaintext-only"
              suppressContentEditableWarning
              onInput={handleInput(idx)}
              onKeyDown={handleKeyDown(idx)}
            />
            {idx < lastIndex ? <span>{delimiter}</span> : null}
          </React.Fragment>
        );
      })}
    </div>
  );
}
