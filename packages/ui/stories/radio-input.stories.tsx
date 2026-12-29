import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import RadioInput from '../src/radio-input';

const meta = {
  title: 'UI/RadioInput',
  component: RadioInput,
  args: {
    id: 'cmp',
    name: 'cmp',
    value: 'score',
    checked: false,
    children: '',
    onChange: () => undefined
  },
  render: function RadioGroup(args) {
    const [value, setValue] = React.useState('score');
    return <>
      {['score', 'SIR', 'level'].map(option => (
        <RadioInput
         {...args}
         key={option}
         id={`cmp-${option}`}
         value={option}
         checked={option === value}
         onChange={() => setValue(option)}>
          {option}
        </RadioInput>
      ))}
    </>;
  }
} satisfies Meta<typeof RadioInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {args: {disabled: true}};
