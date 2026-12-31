/**
 * Dropdown menu, ported from react-dropdown 1.11.0, which is no longer
 * maintained. The class names (`Dropdown-*`) and the behavior are the same, so
 * `styles/_dropdown.scss` applies as before.
 *
 * The MIT License (MIT)
 * Copyright (c) 2014 xvfeng
 */
import React from 'react';
import classNames from 'classnames';

/** An option of a {@link Dropdown} */
export interface DropdownOption {
  value: string;
  label: React.ReactNode;
  className?: string;
}

/** Props of {@link Dropdown} */
export interface DropdownProps {
  options: DropdownOption[];
  /** An option, or the value of one. */
  value?: DropdownOption | string | null;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  onChange?: (option: {value: string; label: React.ReactNode}) => void;
}

/** The option that is displayed */
type Selected = {value: string; label: React.ReactNode};

/** The option that `value` stands for, or the placeholder */
function getSelected(
  value: DropdownProps['value'],
  options: DropdownOption[],
  placeholder: string
): Selected {
  if (!value) {
    return {value: '', label: placeholder};
  }
  if (typeof value === 'string') {
    return options.find(option => option.value === value) ??
      {value, label: value};
  }
  return value;
}

/** Menu to select one of a few options */
export default function Dropdown({
  options,
  value,
  placeholder = 'Select...',
  className,
  disabled = false,
  onChange
}: DropdownProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Selected>(
    () => getSelected(value, options, placeholder)
  );

  // The chosen option stays displayed until `value` changes, even when the
  // parent never passes one.
  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setSelected(getSelected(value, options, placeholder));
  }

  React.useEffect(() => {
    const handleDocumentClick = (event: Event) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('click', handleDocumentClick, false);
    document.addEventListener('touchend', handleDocumentClick, false);
    return () => {
      document.removeEventListener('click', handleDocumentClick, false);
      document.removeEventListener('touchend', handleDocumentClick, false);
    };
  }, []);

  const handleToggle = (event: React.MouseEvent | React.TouchEvent) => {
    if (event.type === 'mousedown' && (event as React.MouseEvent).button !== 0) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    if (!disabled) {
      setIsOpen(!isOpen);
    }
  };

  const handleSelect = (option: DropdownOption) => {
    const newSelected = {value: option.value, label: option.label};
    onChange?.(newSelected);
    setSelected(newSelected);
    setIsOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={classNames('Dropdown-root', className, {'is-open': isOpen})}
    >
      <div
        className={classNames(
          'Dropdown-control',
          {'Dropdown-disabled': disabled}
        )}
        onMouseDown={handleToggle}
        onTouchEnd={handleToggle}
        aria-haspopup="listbox"
      >
        <div
          className={classNames(
            'Dropdown-placeholder',
            {'is-selected': selected.value !== ''}
          )}
        >
          {selected.label}
        </div>
        <div className="Dropdown-arrow-wrapper">
          <span className="Dropdown-arrow" />
        </div>
      </div>
      {isOpen ? (
        <div className="Dropdown-menu" aria-expanded="true">
          {options.length > 0 ? options.map(option => {
            const isSelected = option.value === selected.value;
            return (
              <div
                key={option.value}
                className={classNames(
                  'Dropdown-option',
                  option.className,
                  {'is-selected': isSelected}
                )}
                onMouseDown={() => handleSelect(option)}
                onClick={() => handleSelect(option)}
                role="option"
                aria-selected={isSelected}
              >
                {option.label}
              </div>
            );
          }) : <div className="Dropdown-noresults">No options found</div>}
        </div>
      ) : null}
    </div>
  );
}
