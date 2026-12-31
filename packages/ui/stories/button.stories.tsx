import type {Meta, StoryObj} from '@storybook/react-vite';
import {fn} from 'storybook/test';

import Button from '../src/button';

const meta = {
  title: 'ui/Button',
  component: Button,
  args: {children: 'Analyze', onClick: fn()}
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Primary: Story = {args: {btnStyle: 'primary'}};

export const Info: Story = {args: {btnStyle: 'info'}};

export const Info2: Story = {args: {btnStyle: 'info2'}};

export const Warning: Story = {args: {btnStyle: 'warning'}};

export const Light: Story = {args: {btnStyle: 'light'}};

export const AsLink: Story = {
  args: {btnStyle: 'link', to: '/hivdb/by-sequences/'}
};

export const Disabled: Story = {args: {btnStyle: 'primary', disabled: true}};

export const Sizes: Story = {
  render: args => <>
    <Button {...args} btnSize="small">Small</Button>{' '}
    <Button {...args} btnSize="normal">Normal</Button>{' '}
    <Button {...args} btnSize="large">Large</Button>{' '}
    <Button {...args} btnSize="xlarge">Extra large</Button>
  </>
};
