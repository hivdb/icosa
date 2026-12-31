import React from 'react';

/** Props of all fields. See {@link useEditable}. */
export interface EditableProps {
  /**
   * Whether the field starts as an input. Otherwise it shows its value, and
   * becomes an input as long as the user edits it.
   */
  editableByDefault?: boolean;
  /** Whether the value can't be changed at all. */
  readOnly?: boolean;
}

/** What {@link useEditable} returns */
export interface Editable {
  /** Whether to render an input now. */
  editable: boolean;
  /** Whether the input was opened by the user and should get the focus. */
  autoFocus: boolean;
  /** Turn the value into an input. */
  makeEditable: () => void;
  /** Call this once the input lost the focus. */
  handleBlur: () => void;
}

/**
 * Hook of the fields that show a saved value until the user edits it.
 *
 * @param props - {@link EditableProps}
 * @returns State of the field and functions to change it.
 */
export default function useEditable({
  editableByDefault = true,
  readOnly = false
}: EditableProps): Editable {
  const [opened, setOpened] = React.useState(false);
  const makeEditable = React.useCallback(() => setOpened(true), []);
  const handleBlur = React.useCallback(() => setOpened(false), []);
  return {
    editable: !readOnly && (editableByDefault || opened),
    autoFocus: opened,
    makeEditable,
    handleBlur
  };
}
