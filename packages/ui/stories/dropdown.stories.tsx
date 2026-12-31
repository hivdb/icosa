import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import Dropdown from '../src/dropdown';

const meta = {
  title: 'ui/Dropdown',
  component: Dropdown,
  args: {
    options: [
      {value: '0.01', label: '1%'},
      {value: '0.05', label: '5%'},
      {value: '0.2', label: '20%'}
    ]
  },
  render: function ControlledDropdown(args) {
    const [value, setValue] = React.useState(args.value);
    return (
      <Dropdown
       {...args}
       value={value}
       onChange={option => setValue(option.value)} />
    );
  }
} satisfies Meta<typeof Dropdown>;

export default meta;

type Story = StoryObj<typeof meta>;

/** It has no style of its own: pages use the `dropdown` Sass members */
export const Default: Story = {};

export const Selected: Story = {args: {value: '0.05'}};
