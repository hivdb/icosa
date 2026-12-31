import type {Meta, StoryObj} from '@storybook/react-vite';

import SIRPcntBar from '../src/sars2/sir-pcnt-bar';

const meta = {
  title: 'sierra-views/SIRPcntBar',
  component: SIRPcntBar,
  args: {
    levelPcnts: [
      {level: '1', pcnt: 0.6},
      {level: '2', pcnt: 0.3},
      {level: '3', pcnt: 0.1}
    ]
  }
} satisfies Meta<typeof SIRPcntBar>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Levels: 1 susceptible, 2 partially resistant, 3 resistant */
export const Default: Story = {};

export const NoData: Story = {args: {levelPcnts: []}};
