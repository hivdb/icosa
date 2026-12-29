import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import {Form, TextArea, type TextAreaProps} from '../src';

const meta = {
  title: 'forms/TextArea',
  component: TextArea,
  render: args => <TextAreaExample {...args} />,
  args: {name: 'notes', minRows: 3}
} satisfies Meta<typeof TextArea>;

export default meta;

type Story = StoryObj<typeof meta>;

function TextAreaExample({value: initial = '', ...props}: TextAreaProps) {
  const [value, setValue] = React.useState(initial);
  return <Form><TextArea {...props} value={value} onChange={setValue} /></Form>;
}

export const Default: Story = {};

export const SavedValue: Story = {
  args: {
    value: 'To boldly go\nwhere no man has gone before.',
    editableByDefault: false
  }
};
