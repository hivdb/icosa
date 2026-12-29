import type {Meta, StoryObj} from '@storybook/react-vite';

import Loader from '../src/loader';

const meta = {
  title: 'ui/Loader',
  component: Loader,
  args: {}
} satisfies Meta<typeof Loader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Inline: Story = {
  render: () => <p>Loading the report <Loader inline /></p>
};

/** Covers the window */
export const Modal: Story = {
  args: {modal: true},
  parameters: {docs: {story: {inline: false, height: '200px'}}}
};
