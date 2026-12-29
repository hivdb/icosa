import type {Meta, StoryObj} from '@storybook/react-vite';

import ASIFace from '../src/asiface';

const HIVFACTS = 'https://raw.githubusercontent.com/hivdb/hivfacts/main/data';

const meta = {
  title: 'ASI editor/ASIFace',
  component: ASIFace,
  tags: ['network'],
  args: {
    config: {
      preloads: [
        {
          family: 'HIVDB',
          version: '9.8',
          date: '2025-01-05',
          url: `${HIVFACTS}/algorithms/HIVDB_9.8.xml`
        },
        {
          family: 'HIVDB',
          version: '9.1',
          date: '2022-06-02',
          url: `${HIVFACTS}/algorithms/HIVDB_9.1.xml`
        }
      ],
      defaultPatternsURL: `${HIVFACTS}/patterns_hiv1.csv`
    }
  },
  parameters: {
    layout: 'fullscreen',
    docs: {story: {inline: false, height: '600px'}}
  }
} satisfies Meta<typeof ASIFace>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Loads the algorithms from GitHub and the text editor from jsDelivr */
export const Default: Story = {};
