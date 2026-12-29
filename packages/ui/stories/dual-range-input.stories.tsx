import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import NumberDualRangeInput from '../src/dual-range-input';

const meta = {
  title: 'ui/NumberDualRangeInput',
  component: NumberDualRangeInput,
  args: {
    nameStart: 'start',
    nameEnd: 'end',
    start: 1,
    end: 240,
    min: 1,
    max: 560,
    onChange: () => undefined
  },
  render: function ControlledRange(args) {
    const [range, setRange] = React.useState<Record<string, number>>({
      start: args.start,
      end: args.end
    });
    return (
      <NumberDualRangeInput
       {...args}
       start={range.start}
       end={range.end}
       onChange={(name, value) => setRange({...range, [name]: value})} />
    );
  }
} satisfies Meta<typeof NumberDualRangeInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Disabled: Story = {args: {disabled: true}};
