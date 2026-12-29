import type {Meta, StoryObj} from '@storybook/react-vite';

import SimpleTable, {ColumnDef} from '../src/simple-table';

interface Row {
  [column: string]: unknown;
  mutation: string;
  drugClass: string;
  score: number;
}

const DATA: Row[] = [
  {mutation: 'M41L', drugClass: 'NRTI', score: 5},
  {mutation: 'K65R', drugClass: 'NRTI', score: 45},
  {mutation: 'M184V', drugClass: 'NRTI', score: 15},
  {mutation: 'K103N', drugClass: 'NNRTI', score: 60},
  {mutation: 'Y181C', drugClass: 'NNRTI', score: 30}
];

const meta = {
  title: 'UI/SimpleTable',
  component: SimpleTable<Row>,
  args: {
    columnDefs: [
      new ColumnDef({name: 'drugClass', label: 'Drug class'}),
      new ColumnDef({name: 'mutation', label: 'Mutation'}),
      new ColumnDef({name: 'score', label: 'Score'})
    ],
    data: DATA
  },
  // Room for the button above the table
  decorators: [Story => <div style={{paddingTop: '2rem'}}><Story /></div>]
} satisfies Meta<typeof SimpleTable<Row>>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Click a column title to sort, or use the button to copy or download */
export const Default: Story = {};

export const Compact: Story = {args: {compact: true}};

/** Same neighbors are merged, except in columns with `multiCells` */
export const MergedCells: Story = {
  args: {
    columnDefs: [
      new ColumnDef({
        name: 'drugClass',
        label: 'Drug class',
        rowSpanKeyGetter: row => (row as Row).drugClass
      }),
      new ColumnDef({
        name: 'mutation',
        label: 'Mutation',
        multiCells: true
      }),
      new ColumnDef({
        name: 'score',
        label: 'Score',
        multiCells: true,
        render: score => <strong>{`${score}`}</strong>
      })
    ]
  }
};
