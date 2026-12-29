import type {Meta, StoryObj} from '@storybook/react-vite';
import {fn} from 'storybook/test';

import FileInput from '../src/file-input';

const meta = {
  title: 'ui/FileInput',
  component: FileInput,
  args: {name: 'fasta', onChange: fn()}
} satisfies Meta<typeof FileInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Multiple: Story = {
  args: {multiple: true, placeholder: 'No files chosen'}
};

export const ButtonOnly: Story = {
  args: {hideSelected: true, btnSize: 'small', children: 'Upload'}
};
