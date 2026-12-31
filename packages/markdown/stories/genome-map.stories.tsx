import type {Meta, StoryObj} from '@storybook/react-vite';

import GenomeMap from '../src/genome-map';

const meta = {
  title: 'markdown/GenomeMap',
  component: GenomeMap,
  args: {
    preset: {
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
          shapeType: 'rect', fill: '#b2df8a', color: '#33a02c'
        },
        {
          name: 'RT', label: 'RT', posStart: 100, posEnd: 659,
          shapeType: 'rect', fill: '#a6cee3', color: '#1f78b4'
        },
        {
          name: 'IN', label: 'IN', posStart: 660, posEnd: 947,
          shapeType: 'rect', fill: '#fdbf6f', color: '#b15928'
        }
      ],
      positionGroups: [
        {
          name: 'major',
          label: 'Major',
          positions: [
            {name: 'V82A', pos: 82},
            {name: 'M184V', pos: 283},
            {name: 'Q148H', pos: 807}
          ]
        },
        {
          name: 'accessory',
          label: 'Accessory',
          positions: [
            {name: 'M41L', pos: 140},
            {name: 'G140S', pos: 799}
          ]
        }
      ]
    }
  }
} satisfies Meta<typeof GenomeMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
