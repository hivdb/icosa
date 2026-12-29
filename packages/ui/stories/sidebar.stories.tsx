import type {Meta, StoryObj} from '@storybook/react-vite';

import Sidebar, {SidebarItem} from '../src/sidebar';

const meta = {
  title: 'ui/Sidebar',
  component: Sidebar,
  args: {
    title: 'Drug classes',
    currentSelected: 'NNRTI',
    children: ['NRTI', 'NNRTI', 'PI', 'INSTI'].map(name => (
      <SidebarItem key={name} name={name} to={`/${name}/`}>{name}</SidebarItem>
    ))
  },
  // It is placed in the left margin of the page content
  decorators: [Story => (
    <div style={{marginLeft: '17rem', height: '12rem'}}><Story /></div>
  )]
} satisfies Meta<typeof Sidebar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
