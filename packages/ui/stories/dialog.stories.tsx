import type {Meta, StoryObj} from '@storybook/react-vite';
import React from 'react';

import Button from '../src/button';
import Dialog, {useCloseDialog} from '../src/dialog';

const meta = {
  title: 'ui/Dialog',
  component: Dialog,
  args: {onClose: () => undefined, children: null}
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

function Content() {
  const close = useCloseDialog();
  return <>
    <h2>Merge MRNs</h2>
    <p>This medical record number can only be merged into another one.</p>
    <Button onClick={close}>Close</Button>
  </>;
}

function DialogExample(props: Partial<React.ComponentProps<typeof Dialog>>) {
  const [open, setOpen] = React.useState(false);
  return <>
    <Button onClick={() => setOpen(true)}>Merge...</Button>
    {open ? (
      <Dialog label="Merge MRNs" {...props} onClose={() => setOpen(false)}>
        <Content />
      </Dialog>
    ) : null}
  </>;
}

export const Default: Story = {
  args: {width: '42rem'},
  render: ({width}) => <DialogExample width={width} />
};

/** Only its buttons close it, for forms that would lose what was typed */
export const KeptOpen: Story = {
  args: {closeOnBlur: false, width: '42rem'},
  render: ({width, closeOnBlur}) => (
    <DialogExample width={width} closeOnBlur={closeOnBlur} />
  )
};
