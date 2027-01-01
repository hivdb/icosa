import type {Meta, StoryObj} from '@storybook/react-vite';

import {HoverPopup, usePopup} from '../src/popup';

const meta = {
  title: 'ui/Popup',
  component: HoverPopup,
  args: {
    children: 'M184V',
    message: 'Resistance to 3TC and FTC',
    position: 'right'
  }
} satisfies Meta<typeof HoverPopup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The pointer and the Tab key can go into the message */
export const WithLink: Story = {
  args: {
    children: <button type="button">3′ end trimming</button>,
    message: <>See <a href="#guide">the guide of cutadapt</a></>,
    noUnderline: true
  }
};

/**
 * `usePopup`, for many triggers. Move the pointer over a link, or go to it
 * with the Tab key.
 */
export const ManyTriggers: Story = {
  render: function ManyTriggers() {
    const {triggerProps, popup} = usePopup();
    return (
      <p style={{padding: '4rem'}}>
        Position 184:{' '}
        <a href="#v" {...triggerProps('V: 19 of 1,944 persons')}>V</a>,{' '}
        <a href="#i" {...triggerProps('I: 3 of 1,944 persons')}>I</a>
        {popup}
      </p>
    );
  }
};

/** `usePopup` which opens with a click */
export const OnClick: Story = {
  render: function OnClick() {
    const {triggerProps, popup} = usePopup({
      on: 'click', position: 'bottom', arrow: true
    });
    return <>
      <button type="button" {...triggerProps(<>
        Read <a href="#more">more about it</a>
      </>)}>Details</button>
      {popup}
    </>;
  }
};
