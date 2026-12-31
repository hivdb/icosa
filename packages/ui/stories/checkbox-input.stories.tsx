import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import CheckboxInput from '../src/checkbox-input';

const meta = {
  title: 'ui/CheckboxInput',
  component: CheckboxInput,
  args: {
    id: 'show-all',
    children: 'Show all mutations',
    onChange: () => undefined
  },
  render: function ControlledCheckbox({checked: initial = false, ...args}) {
    const [checked, setChecked] = React.useState(initial);
    return (
      <CheckboxInput
       {...args}
       checked={checked}
       onChange={evt => setChecked(evt.currentTarget.checked)} />
    );
  }
} satisfies Meta<typeof CheckboxInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Checked: Story = {args: {checked: true}};

export const Disabled: Story = {args: {disabled: true}};
