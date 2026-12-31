import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import {Form, SelectInput, type SelectInputProps} from '../src';

const NAMES = [
  'McCoy, Leonard', 'Crusher, Beverly', 'Bashir, Julian', 'Phlox', 'Chapel, C.'
];

const meta = {
  title: 'forms/SelectInput',
  component: SelectInput,
  render: args => <SelectInputExample {...args} />,
  args: {
    name: 'physicianId',
    label: 'Physician',
    options: NAMES.map((label, idx) => ({value: `${idx}`, label}))
  }
} satisfies Meta<typeof SelectInput>;

export default meta;

type Story = StoryObj<typeof meta>;

function SelectInputExample({
  value: initial = null, options: initialOptions, ...props
}: SelectInputProps) {
  const [value, setValue] = React.useState(initial);
  const [options, setOptions] = React.useState(initialOptions);
  return (
    <Form>
      <SelectInput
        {...props}
        options={options}
        value={value}
        onChange={option => setValue(option?.value ?? null)}
        onCreate={({label}) => {
          setOptions([{label, value: label}, ...options]);
          setValue(label);
        }}
      />
    </Form>
  );
}

export const Default: Story = {};

/** Type a name that is not in the list */
export const Creatable: Story = {args: {allowCreate: true}};

/** Only the visible options are rendered */
export const ManyOptions: Story = {
  args: {
    options: Array.from({length: 5000}, (_, idx) => ({
      value: `${idx}`, label: `Physician ${idx + 1}`
    }))
  }
};

export const SavedValue: Story = {
  args: {value: '1', editableByDefault: false}
};
