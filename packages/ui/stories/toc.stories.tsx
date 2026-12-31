import type {Meta, StoryObj} from '@storybook/react-vite';

import {AutoTOC} from '../src/toc';

const meta = {
  title: 'ui/AutoTOC',
  component: AutoTOC,
  args: {
    children: <>
      <h2 id="nrti">NRTI</h2>
      <h3 id="tams">Thymidine analog mutations</h3>
      <h3 id="m184v">M184V</h3>
      <h2 id="nnrti">NNRTI</h2>
      <h3 id="k103n">K103N</h3>
    </>
  }
} satisfies Meta<typeof AutoTOC>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Lists the headings of its content */
export const Default: Story = {};
