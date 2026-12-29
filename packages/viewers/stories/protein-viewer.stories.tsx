import type {Meta, StoryObj} from '@storybook/react-vite';

import ProteinViewer from '../src/protein-viewer';

const meta = {
  title: 'Viewers/ProteinViewer',
  component: ProteinViewer,
  tags: ['network'],
  args: {
    views: [{
      pdb: '6M0J',
      name: 'Receptor-binding domain',
      sele: '306-534 AND :E',
      defaultCameraState: {}
    }],
    positions: [
      {position: 417, label: 'K417', bgColor: 0xff0000, color: 0xffffff},
      {position: 484, label: 'E484', bgColor: 0xff0000, color: 0xffffff},
      {position: 501, label: 'N501', bgColor: 0xff0000, color: 0xffffff}
    ]
  }
} satisfies Meta<typeof ProteinViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Loads the structure from RCSB */
export const Default: Story = {};
