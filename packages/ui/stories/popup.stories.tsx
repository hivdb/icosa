import type {Meta, StoryObj} from '@storybook/react-vite';

import {HoverPopup} from '../src/popup';

const meta = {
  title: 'ui/HoverPopup',
  component: HoverPopup,
  args: {
    children: 'M184V',
    message: 'Resistance to 3TC and FTC',
    position: 'right'
  }
} satisfies Meta<typeof HoverPopup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
