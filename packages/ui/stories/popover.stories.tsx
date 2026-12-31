import type {Meta, StoryObj} from '@storybook/react-vite';

import {usePopover} from '../src/popover';

function PopoverExample() {
  const {triggerProps, popover} = usePopover();
  return (
    <p style={{padding: '4rem'}}>
      Position 184:{' '}
      <a href="#v" {...triggerProps('V: 19 of 1,944 persons')}>V</a>,{' '}
      <a href="#i" {...triggerProps('I: 3 of 1,944 persons')}>I</a>
      {popover}
    </p>
  );
}

const meta = {
  title: 'ui/usePopover',
  component: PopoverExample
} satisfies Meta<typeof PopoverExample>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Move the pointer over a link, or go to it with the Tab key */
export const Default: Story = {};
