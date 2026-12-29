import type {Meta, StoryObj} from '@storybook/react-vite';

import Markdown from '../src/markdown';

const meta = {
  title: 'UI/Markdown',
  component: Markdown,
  args: {
    children: [
      '## Resistance to NRTIs\n\n',
      '**M184V** causes high-level resistance to 3TC and FTC[^Miller12].\n\n',
      '| Mutation | Score |\n| --- | --- |\n| M184V | 60 |\n| K65R | 30 |\n\n',
      '### Thymidine analog mutations\n\nM41L, D67N, K70R, L210W, T215Y ',
      'and K219Q.\n\n',
      '[^Miller12]: Miller V. et al. An example of a reference. 2012.\n'
    ]
  }
} satisfies Meta<typeof Markdown>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithTOC: Story = {args: {toc: true}};

export const CollapsableSections: Story = {
  args: {collapsableLevels: ['h3']}
};

/** Tables and genome maps are referred to by name, see docs/ */
export const TableMacro: Story = {
  args: {
    children: '[table]\nscores\n[/table]\n',
    tables: {
      scores: {
        columnDefs: [
          {name: 'mutation', label: 'Mutation'},
          {name: 'score', label: 'Score'}
        ],
        data: [
          {mutation: 'M184V', score: 60},
          {mutation: 'K65R', score: 30}
        ]
      }
    }
  }
};
