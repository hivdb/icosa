import type {Meta, StoryObj} from '@storybook/react-vite';

import Breadcrumb from '../src/breadcrumb';

const meta = {
  title: 'ui/Breadcrumb',
  component: Breadcrumb,
  args: {
    paths: [
      {to: '/', label: 'Home'},
      {to: '/patients/', label: 'Patients'},
      {to: '/patients/1/', label: 'McCoy, Leonard', isCurrent: true}
    ]
  }
} satisfies Meta<typeof Breadcrumb>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
