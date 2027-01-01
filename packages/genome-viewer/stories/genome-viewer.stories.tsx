import type {Meta, StoryObj} from '@storybook/react-vite';

import GenomeViewer from '../src/viewer';
import style from '../src/style.module.scss';

const presets = [
  {name: 'hiv1-pol', label: 'HIV-1 pol'},
  {name: 'hiv2-pol', label: 'HIV-2 pol'}
];

const makePresetLoader = () => async () => ({
  presets,
  name: 'hiv1-pol',
  label: 'HIV-1 pol',
  width: 900,
  height: 90,
  paddingLeft: 90,
  paddingRight: 60,
  paddingTop: 30,
  domains: [{posStart: 1, posEnd: 947, scaleRatio: 1}],
  regions: [
    {
      name: 'PR', label: 'PR', posStart: 1, posEnd: 99,
      shapeType: 'rect' as const, fill: '#b2df8a', color: '#33a02c'
    },
    {
      name: 'RT', label: 'RT', posStart: 100, posEnd: 659,
      shapeType: 'rect' as const, fill: '#a6cee3', color: '#1f78b4'
    },
    {
      name: 'IN', label: 'IN', posStart: 660, posEnd: 947,
      shapeType: 'rect' as const, fill: '#fdbf6f', color: '#b15928'
    }
  ],
  positionGroups: [{
    name: 'major',
    label: 'Major',
    positions: [
      {name: 'V82A', pos: 82},
      {name: 'M184V', pos: 283},
      {name: 'Q148H', pos: 807}
    ]
  }]
});

const meta = {
  title: 'genome-viewer/GenomeViewer',
  component: GenomeViewer,
  decorators: [
    Story => <div className={style['genome-viewer']}><Story /></div>
  ],
  args: {makePresetLoader, name: 'hiv1-pol'}
} satisfies Meta<typeof GenomeViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

/** What the route of one preset shows */
export const Default: Story = {};
