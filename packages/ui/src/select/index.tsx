import React from 'react';
import ReactSelect from 'react-select';
import AsyncSelect from 'react-select/async';
import CreatableSelect from 'react-select/creatable';
import AsyncCreatableSelect from 'react-select/async-creatable';

import VirtualMenuList from './virtual-menu-list';
import type {SelectProps, SelectOption} from './types';

// Re-export types for external use
export type {
  SelectHandle,
  SelectOption,
  SelectOptionGroup,
  SelectProps
} from './types';

// Menus with more options only render the visible ones
const MAX_RENDERED_OPTIONS = 100;

/**
 * Creates the label for a new option in react-select v5.
 *
 * @param inputValue - The input string from the user
 * @param labelName - The label name for the select (e.g., "mutation")
 * @returns The formatted label string
 */
function formatCreateLabel(inputValue: string, labelName?: string): string {
  return `Create ${labelName?.toLowerCase() || 'option'} "${inputValue}"`;
}

/**
 * Creates the data for a new option in react-select v5.
 *
 * @param inputValue - The input string from the user
 * @param optionLabel - What the menu shows, made by `formatCreateLabel`
 * @returns A new SelectOption object
 */
function getNewOptionData<Option extends SelectOption>(
  inputValue: string, optionLabel: React.ReactNode
): Option {
  const option: SelectOption & {__isNew__: boolean} = {
    label: String(optionLabel),
    value: inputValue,
    // The default filter of react-select keeps these options
    __isNew__: true,
    className: 'Select-create-option-placeholder'
  };
  // More data is only in options which have been created
  return option as SelectOption as Option;
}

/**
 * Validates if a new option should be created in react-select v5.
 *
 * @param inputValue - The input string from the user
 * @returns true if the input is valid for creating a new option
 */
function isNotBlank(inputValue: string): boolean {
  return inputValue.trim().length > 0;
}

/**
 * A flexible select component that supports async loading and creation of new
 * options.
 *
 * @param props - Component props
 * @returns A configured ReactSelect component
 */
export default function Select<Option extends SelectOption = SelectOption>({
  options,
  allowCreate,
  loadOptions,
  value,
  name,
  label: labelName,
  onChange,
  onCreate,
  promptTextCreator,
  isValidNewOption = isNotBlank,
  components,
  ...props
}: SelectProps<Option>) {
  const handleChange = React.useCallback(
    (newValue: Option | null) => {
      onChange(newValue);
    },
    [onChange]
  );

  const handleCreateOption = React.useCallback(
    (inputValue: string) => {
      if (onCreate) {
        onCreate({label: inputValue});
      }
    },
    [onCreate]
  );

  const formatCreateLabelCallback = React.useCallback(
    (inputValue: string) => {
      if (promptTextCreator) {
        const result = promptTextCreator(inputValue);
        if (typeof result === 'string') {
          return result;
        }
        return result.prompt || result.label;
      }
      return formatCreateLabel(inputValue, labelName);
    },
    [labelName, promptTextCreator]
  );

  const isLong = (
    !!options && options.length > MAX_RENDERED_OPTIONS &&
    options.every(option => !('options' in option && option.options))
  );
  const allComponents = React.useMemo(
    () => (isLong ?
      {MenuList: VirtualMenuList<Option>, ...components} :
      components),
    [isLong, components]
  );

  // Common props for all select variants
  const commonProps = {
    ...props,
    name,
    value,
    onChange: handleChange,
    options,
    components: allComponents
  };

  // Props specific to creatable variants (react-select v5 API)
  const creatableProps = allowCreate ? {
    formatCreateLabel: formatCreateLabelCallback,
    getNewOptionData: getNewOptionData<Option>,
    isValidNewOption,
    onCreateOption: handleCreateOption
  } : {};

  // Props specific to async variants
  const asyncProps = loadOptions ? {
    loadOptions
  } : {};

  // Determine which react-select variant to use based on props
  // Use early returns to avoid type assertions

  if (loadOptions && allowCreate) {
    return <AsyncCreatableSelect {...commonProps} {...asyncProps} {...creatableProps} />;
  }

  if (loadOptions) {
    return <AsyncSelect {...commonProps} {...asyncProps} />;
  }

  if (allowCreate) {
    return <CreatableSelect {...commonProps} {...creatableProps} />;
  }

  return <ReactSelect {...commonProps} />;
}
