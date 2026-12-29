import type {Meta, StoryObj} from '@storybook/react-vite';

import References, {
  ReferenceContext,
  RefDefinition,
  RefLink,
  useReference
} from '../src/references';

const meta = {
  title: 'UI/References',
  component: References,
  render: function Article() {
    return (
      <ReferenceContext.Provider value={useReference()}>
        <p>
          M184V increases the susceptibility to AZT
          <RefLink name="Miller12" />, unlike K65R<RefLink name="Smith20" />.
        </p>
        <RefDefinition name="Miller12">
          Miller V. et al. An example of a reference. 2012.
        </RefDefinition>
        <RefDefinition name="Smith20">
          Smith A. et al. Another example. 2020.
        </RefDefinition>
        <References />
      </ReferenceContext.Provider>
    );
  }
} satisfies Meta<typeof References>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Click a number to read the reference */
export const Default: Story = {};
