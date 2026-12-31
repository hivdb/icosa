import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import Paginator from '../src/paginator';

const NAMES = Array.from({length: 60}, (_, idx) => `Sequence ${idx + 1}`);

const meta = {
  title: 'ui/Paginator',
  component: Paginator,
  args: {
    currentSelected: NAMES[0],
    footnote: 'Scroll or drag the bar to see the others.',
    children: null
  },
  render: function ControlledPaginator(args) {
    const [selected, setSelected] = React.useState(args.currentSelected);
    return (
      <Paginator {...args} currentSelected={selected}>
        {NAMES.map(name => (
          <Paginator.Item
           key={name}
           name={name}
           onClick={() => setSelected(name)}>
            {name}
          </Paginator.Item>
        ))}
      </Paginator>
    );
  }
} satisfies Meta<typeof Paginator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
