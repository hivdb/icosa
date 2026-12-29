import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-vite';

import AlgVerSelect, {
  getLatestVersion
} from '../src/algver-select';

const CONFIG = {
  algorithmVersions: {
    HIVDB: [
      ['9.7', '2024-06-01', 'HIV1'],
      ['9.8', '2025-01-05', 'HIV1']
    ],
    ANRS: [
      ['33', '2022-10-01', 'HIV1'],
      ['34', '2023-11-01', 'HIV1']
    ],
    Rega: [['10.0', '2017-05-22', 'HIV1']]
  },
  excludeAlgorithmVersions: []
};

const meta = {
  title: 'sierra-ui/AlgVerSelect',
  component: AlgVerSelect,
  args: {
    config: CONFIG,
    name: 'algorithm',
    onChange: () => undefined
  },
  render: function ControlledSelect(args) {
    const [value, setValue] = React.useState<any>(
      getLatestVersion('HIVDB', CONFIG)
    );
    return <AlgVerSelect {...args} value={value} onChange={setValue} />;
  }
} satisfies Meta<typeof AlgVerSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
