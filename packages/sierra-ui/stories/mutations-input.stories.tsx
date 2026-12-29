import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import MutationsInput from '../src/mutations-input';

const meta = {
  title: 'sierra-ui/MutationsInput',
  component: MutationsInput,
  args: {
    config: {
      geneReferences: {
        PR: (
          'PQITLWQRPLVTIKIGGQLKEALLDTGADDTVLEEMSLPGRWKPKMIGGIGGFIKVRQYDQILIE' +
          'ICGHKAIGTVLVGPTPVNIIGRNLLTQIGCTLNF'
        )
      },
      geneDisplay: {PR: 'PR'},
      geneSynonyms: {Protease: 'PR'},
      mutationSuggestions: [{
        gene: 'PR',
        mutations: [[50, 'LV'], [82, 'AFT'], [90, 'M']]
      }],
      messages: {
        'pattern-analysis-input-placeholder': 'Enter mutations'
      }
    },
    mutations: ['PR:V82A'],
    onChange: () => undefined
  },
  render: function ControlledInput(args) {
    const [mutations, setMutations] = React.useState(args.mutations);
    return (
      <MutationsInput
       {...args}
       mutations={mutations}
       onChange={({mutations}) => setMutations(mutations as string[])} />
    );
  }
} satisfies Meta<typeof MutationsInput>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Type or paste mutations of the protease, such as "I50V, L90M" */
export const Default: Story = {};
