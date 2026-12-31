import type {Meta, StoryObj} from '@storybook/react-vite';

import NGS2CodFreq from '../src';

const meta = {
  title: 'ngs2codfreq/NGS2CodFreq',
  component: NGS2CodFreq,
  args: {
    config: {
      messages: {
        'ngs2codfreq-placeholder': 'Drop FASTQ files here',
        'ngs2codfreq-primer-fasta-input-desc':
          'Enter the sequences of the primers.',
        'ngs2codfreq-primer-bed-input-desc':
          'Enter the locations of the primers in the reference sequence.'
      },
      cmsStages: {},
      refSequenceName: 'HXB2'
    },
    runners: [{profile: 'HIV1.json'}]
  }
} satisfies Meta<typeof NGS2CodFreq>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Files are only paired by their names here; submitting them needs the server */
export const Default: Story = {};

/** With the settings of the trimming and filtering */
export const WithOptions: Story = {args: {showOptionsForm: true}};
