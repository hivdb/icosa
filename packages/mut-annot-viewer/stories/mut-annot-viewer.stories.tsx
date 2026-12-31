import type {Meta, StoryObj} from '@storybook/react-vite';
import {useRouter} from 'found';

import MutAnnotViewer from '../src/viewer';
import type {MutAnnotPreset} from '../src/types';
import style from '../src/style.module.scss';

const refSequence = (
  'PQITLWQRPLVTIKIGGQLKEALLDTGADDTVLEEMNLPGRWKPKMIGGIGGFIKVRQYD' +
  'QILIEICGHKAIGTVLVGPTPVNIIGRNLLTQIGCTLNF'
);

const major: [number, string[]][] = [
  [30, ['N']],
  [32, ['I']],
  [47, ['V', 'A']],
  [48, ['V', 'M']],
  [50, ['V', 'L']],
  [54, ['V', 'T', 'A', 'L', 'M']],
  [76, ['V']],
  [82, ['A', 'T', 'F', 'S', 'L']],
  [84, ['V']],
  [88, ['S']],
  [90, ['M']]
];
const activeSite = [25, 26, 27];

const annotationLoader: MutAnnotPreset['annotationLoader'] = async () => ({
  refSequence,
  fragmentOptions: [
    {name: 'Protease', seqFragment: [1, 99]},
    {name: 'Flap', seqFragment: [43, 58]}
  ],
  proteinViews: [],
  annotCategories: [
    {
      name: 'Function',
      display: 'Function',
      dropdown: true,
      defaultAnnot: 'Active site',
      annotStyle: 'colorBox'
    },
    {
      name: 'Resistance',
      display: 'Major resistance mutations',
      checkbox: true,
      defaultAnnot: 'Major mutations',
      annotStyle: 'aminoAcids'
    }
  ],
  annotations: [
    {name: 'Active site', level: 'position', category: 'Function'},
    {name: 'Major mutations', level: 'aminoAcid', category: 'Resistance'}
  ],
  positions: [
    ...activeSite.map(position => ({
      position,
      annotations: [
        {name: 'Active site', value: 'Active site', citationIds: []}
      ]
    })),
    ...major.map(([position, aminoAcids]) => ({
      position,
      annotations: [{name: 'Major mutations', aminoAcids, citationIds: []}]
    }))
  ],
  citations: {},
  comments: {
    data: [{position: 84, comment: ['I84V reduces susceptibility to PIs.']}],
    references: ''
  }
});

/** What the route of one preset shows */
function PresetPage(
  {preset}: Pick<React.ComponentProps<typeof MutAnnotViewer>, 'preset'>
) {
  const {match, router} = useRouter();
  return <MutAnnotViewer {...{preset, match, router}} />;
}

const meta = {
  title: 'mut-annot-viewer/MutAnnotViewer',
  component: PresetPage,
  decorators: [
    Story => <div className={style['mut-annot-viewer']}><Story /></div>
  ],
  args: {
    preset: {name: 'hiv1-pr', display: 'HIV-1 protease', annotationLoader}
  }
} satisfies Meta<typeof PresetPage>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Select positions with the mouse to see comments on them */
export const Default: Story = {};
