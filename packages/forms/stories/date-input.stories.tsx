import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import {DateInput, Form, type DateInputProps} from '../src';

const meta = {
  title: 'forms/DateInput',
  component: DateInput,
  render: args => <DateInputExample {...args} />,
  args: {name: 'collectedOn'}
} satisfies Meta<typeof DateInput>;

export default meta;

type Story = StoryObj<typeof meta>;

function DateInputExample({value: initial = null, ...props}: DateInputProps) {
  const [value, setValue] = React.useState(initial);
  return <Form><DateInput {...props} value={value} onChange={setValue} /></Form>;
}

export const Default: Story = {};

/** The calendar opens at a likely year instead of today */
export const Birthday: Story = {
  args: {name: 'birthday', label: 'DOB', openToDate: new Date(1990, 0, 1)}
};

export const SavedValue: Story = {
  args: {value: new Date(2017, 5, 18), editableByDefault: false}
};
