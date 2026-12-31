import type {Meta, StoryObj} from '@storybook/react-vite';

import Intro, {IntroHeader, IntroHeaderSupplement} from '../src/intro';

const meta = {
  title: 'ui/Intro',
  component: Intro,
  args: {
    children: [
      <IntroHeader key="header">
        <h1>HIVDB Program</h1>
        <IntroHeaderSupplement>Last updated on 2026-12-01</IntroHeaderSupplement>
      </IntroHeader>,
      <p key="text">Enter sequences or mutations to get their scores.</p>
    ]
  }
} satisfies Meta<typeof Intro>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Top of a page */
export const Default: Story = {};
