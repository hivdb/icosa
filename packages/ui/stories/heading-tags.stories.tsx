import type {Meta, StoryObj} from '@storybook/react-vite';

import {H1, H2, H3, H4, H5, H6} from '../src/heading-tags';

const meta = {
  title: 'ui/HeadingTags',
  component: H2,
  args: {children: 'Drug resistance summary'}
} satisfies Meta<typeof H2>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Point at it to get a link to the section */
export const Default: Story = {};

export const WithoutAnchor: Story = {args: {disableAnchor: true}};

export const Levels: Story = {
  render: () => <>
    <H1>Heading 1</H1>
    <H2>Heading 2</H2>
    <H3>Heading 3</H3>
    <H4>Heading 4</H4>
    <H5>Heading 5</H5>
    <H6>Heading 6</H6>
  </>
};
