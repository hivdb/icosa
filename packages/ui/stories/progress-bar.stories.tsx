import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import ProgressBar from '../src/smooth-progress-bar/progress-bar';
import SmoothProgressBar from '../src/smooth-progress-bar';

const meta = {
  title: 'UI/ProgressBar',
  component: ProgressBar,
  args: {completed: 40}
} satisfies Meta<typeof ProgressBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Moves on its own between two known states of a long task */
export const Smooth: Story = {
  render: () => (
    <SmoothProgressBar
     loaded={false}
     progress={10}
     nextProgress={60}
     total={100}
     progressText={(progress, total) => (
       `${progress} of ${total} sequences analyzed`
     )} />
  )
};
