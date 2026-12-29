import type {Meta, StoryObj} from '@storybook/react-vite';

import Collapsable from '../src/collapsable';
import {H3} from '../src/heading-tags';

const meta = {
  title: 'UI/Collapsable',
  component: Collapsable,
  args: {
    children: ['NRTI', 'NNRTI', 'INSTI'].map(drugClass => (
      <Collapsable.Section level={3} key={drugClass}>
        <H3 id={drugClass}>{drugClass}</H3>
        <p>Mutations associated with resistance to {drugClass}s.</p>
      </Collapsable.Section>
    ))
  }
} satisfies Meta<typeof Collapsable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
