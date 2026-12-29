import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import {Form, TextInput, type TextInputProps} from '../src';

const meta = {
  title: 'forms/TextInput',
  component: TextInput,
  render: args => <TextInputExample {...args} />,
  args: {name: 'labName', placeholder: 'Name of the lab'}
} satisfies Meta<typeof TextInput>;

export default meta;

type Story = StoryObj<typeof meta>;

function TextInputExample({value: initial = '', ...props}: TextInputProps) {
  const [value, setValue] = React.useState(initial);
  return <Form><TextInput {...props} value={value} onChange={setValue} /></Form>;
}

export const Default: Story = {};

/** The comma, the arrow keys, Home and End move between the parts */
export const Parts: Story = {
  args: {
    name: 'fullname',
    label: 'Full name',
    placeholder: ['Lastname', 'Firstname'],
    delimiter: ', '
  }
};

export const SavedValue: Story = {
  args: {value: 'Starfleet Medical', editableByDefault: false}
};

export const ReadOnly: Story = {
  args: {value: 'Starfleet Medical', readOnly: true}
};

export const WithMessages: Story = {
  args: {
    messages: [
      {level: 'error', text: 'Lab name is required.'},
      {level: 'warning', text: 'A similar lab exists.'},
      {level: 'info', text: 'The name appears on the report.'}
    ]
  }
};
