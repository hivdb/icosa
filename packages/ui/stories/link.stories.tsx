import type {Meta, StoryObj} from '@storybook/react-vite';

import Link from '../src/link';
import ExtLink from '../src/link/external';

const meta = {
  title: 'UI/Link',
  component: Link,
  args: {to: '/page/release-notes/', children: 'Release notes'}
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Help: Story = {
  args: {linkStyle: 'help', children: 'What is a CodFreq file?'}
};

/** Opens in a new tab */
export const External: Story = {
  render: () => <ExtLink href="https://hivdb.stanford.edu">HIVDB</ExtLink>
};
