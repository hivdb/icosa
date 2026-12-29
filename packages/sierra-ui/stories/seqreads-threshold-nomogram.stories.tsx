import type {Meta, StoryObj} from '@storybook/react-vite';

import Nomogram from '../src/seqreads-threshold-nomogram';

import report from './nomogram-report.json';

const meta = {
  title: 'sierra-ui/SeqReadsThresholdNomogram',
  component: Nomogram,
  args: {
    cutoffKeyPoints: report.cutoffKeyPoints,
    mixtureRateThreshold: report.maxMixtureRate,
    minPrevalenceThreshold: report.minPrevalence,
    mixtureRateActual: report.mixtureRate,
    minPrevalenceActual: report.actualMinPrevalence
  }
} satisfies Meta<typeof Nomogram>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
