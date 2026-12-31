import type {Meta, StoryObj} from '@storybook/react-vite';

import Infobox from '../src/infobox';
import InfoboxPlaceholder from '../src/infobox/placeholder';

const meta = {
  title: 'ui/Infobox',
  component: Infobox,
  args: {
    items: [
      {title: 'Physician', value: 'McCoy, Leonard'},
      {title: 'Clinic', titlePlural: 'Clinics', value: [
        'Starfleet Medical', 'Enterprise'
      ]},
      {title: 'Collected on', value: '06/18/2347'}
    ]
  }
} satisfies Meta<typeof Infobox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** A double click on the box opens the page, too */
export const WithPage: Story = {
  args: {hoverTip: 'view this sample', linkTo: '/samples/1/'}
};

/** Next to the other boxes, to add a record */
export const Placeholder: Story = {
  render: () => (
    <InfoboxPlaceholder linkTo="/samples/new/">Add new sample</InfoboxPlaceholder>
  )
};
