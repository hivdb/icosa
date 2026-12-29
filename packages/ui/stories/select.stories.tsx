import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import Select, {type SelectOption} from '../src/select';

const OPTIONS: SelectOption[] = ['M41L', 'K65R', 'L74V', 'Y115F', 'M184V']
  .map(mutation => ({label: mutation, value: mutation}));

const meta = {
  title: 'UI/Select',
  component: Select,
  args: {
    name: 'mutation',
    label: 'Mutation',
    placeholder: 'Select a mutation...',
    options: OPTIONS,
    onChange: () => undefined
  },
  render: function ControlledSelect(args) {
    const [value, setValue] = React.useState<SelectOption | null>(null);
    return <Select {...args} value={value} onChange={setValue} />;
  }
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Groups: Story = {
  args: {
    options: [
      {label: 'NRTI', options: OPTIONS},
      {
        label: 'NNRTI',
        options: [
          {label: 'K103N', value: 'K103N'},
          {label: 'Y181C', value: 'Y181C'}
        ]
      }
    ]
  }
};

export const LoadedOptions: Story = {
  args: {
    placeholder: 'Type to search...',
    options: undefined,
    loadOptions: (input, callback) => {
      setTimeout(() => callback(OPTIONS.filter(
        ({label}) => label.toLowerCase().includes(input.toLowerCase())
      )), 500);
    }
  }
};

export const NewOptions: Story = {
  args: {allowCreate: true, placeholder: 'Select or add a mutation...'}
};
