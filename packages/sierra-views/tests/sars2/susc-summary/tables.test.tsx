import {render} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';

const {context} = vi.hoisted(() => ({context: {
  config: {messages: {}} as any, loading: false
}}));

vi.mock('found', () => ({
  Link: (props: any) => <a href={props.to}>{props.children}</a>,
  withRouter: (component: any) => component,
  useRouter: () => ({match: {location: {query: {}}}, router: {}})
}));
vi.mock('@hivdb/sierra-ui/config-context', () => ({
  default: {
    use: () => [context.loading ? null : context.config, context.loading],
    Consumer: ({children}: any) => children(context.config)
  }
}));
// Shows the bars as text
vi.mock('../../../src/sars2/sir-pcnt-bar', () => ({
  default: ({levelPcnts}: any) => (
    <>{levelPcnts.map(({pcnt}: any) => pcnt.toFixed(2)).join('/')}</>
  )
}));

import AbSummary from '../../../src/sars2/susc-summary/ab-susc-summary';
import CpSummary from '../../../src/sars2/susc-summary/cp-susc-summary';
import VpSummary from '../../../src/sars2/susc-summary/vp-susc-summary';

const row = {
  variant: null, displayOrder: 0, references: [],
  mutations: [{text: 'E484K', position: 484, AAs: 'K', reference: 'E'}]
};
const counts = {
  references: [], cumulativeCount: 5, cumulativeFold: {median: 3},
  itemsByResistLevel: [
    {resistanceLevel: 'susceptible', cumulativeCount: 3},
    {resistanceLevel: 'resistant', cumulativeCount: 1},
    // Not a level of the bar
    {resistanceLevel: 'undetermined', cumulativeCount: 7},
    {resistanceLevel: null, cumulativeCount: 7}
  ]
};
const noLevels = {
  ...counts, itemsByResistLevel: [{resistanceLevel: null, cumulativeCount: 7}]
};

const summary = (rows: any[]): any => ({itemsByVariantOrMutations: rows});

context.config.messages = {
  'no-cp-susc-result': 'nothing on CP',
  'no-vp-susc-result': 'nothing on VP',
  'no-mab-susc-result': 'nothing on mAbs',
  'mab-footnote': 'about mAbs'
};

describe.each([
  ['convalescent plasma', 'CP', (items: any[]) => (
    <CpSummary convPlasmaSuscSummary={
      summary(items.map(item => ({...row, ...item})))
    } />
  )],
  ['vaccinee plasma', 'VP', (items: any[]) => (
    <VpSummary vaccPlasmaSuscSummary={
      summary(items.map(item => (
        {...row, itemsByVaccine: [{vaccineName: 'X', ...item}]}
      )))
    } />
  )]
])('table of %s', (_, abbr, table) => {
  it('shows the share of the known levels', () => {
    const {container} = render(table([counts]));
    expect(container.textContent).toContain('0.75/0.00/0.25');
    expect(container.textContent).toContain('5-to-24-fold');
  });

  it('shows no share without levels', () => {
    const {container} = render(table([noLevels]));
    expect(container.textContent).toContain('0.00/0.00/0.00');
  });

  it('says so without results', () => {
    const {container} = render(table([]));
    expect(container.textContent).toContain(`nothing on ${abbr}`);
    expect(container.querySelector('table')).toBeNull();
  });
});

describe('table of monoclonal antibodies', () => {
  const antibodies = [
    {name: 'Bamlanivimab', abbrName: 'BAM', priority: 1},
    {name: 'Etesevimab', abbrName: 'ETE', priority: 2}
  ];
  const table = (rows: any[]) => (
    <AbSummary
     antibodies={antibodies} antibodySuscSummary={summary(rows)} />
  );
  const rows = [{
    ...row, variantMatchingMutations: [], variantExtraMutations: [],
    variantMissingMutations: [],
    itemsByAntibody: [{
      antibodies: [antibodies[1], antibodies[0]],
      cumulativeCount: 1, cumulativeFold: {median: 12}
    }]
  }];

  it('shows the folds and the footnote', () => {
    const {container} = render(table(rows));
    expect(container.textContent).toContain('12');
    expect(container.textContent).toContain('about mAbs');
  });

  it('says so without results', () => {
    expect(render(table([])).container.textContent)
      .toContain('nothing on mAbs');
  });

  it('has no text while the messages are loading', () => {
    context.loading = true;
    try {
      const {container, rerender} = render(table(rows));
      expect(container.querySelector('table')).not.toBeNull();
      expect(container.textContent).not.toContain('Susceptibility levels');
      rerender(table([]));
      expect(container.textContent).toBe('');
    }
    finally {
      context.loading = false;
    }
  });

  it('has no text without messages', () => {
    const {messages} = context.config;
    context.config.messages = {};
    try {
      const {container, rerender} = render(table(rows));
      expect(container.textContent).toContain('Susceptibility levels');
      rerender(table([]));
      expect(container.textContent).toBe('');
    }
    finally {
      context.config.messages = messages;
    }
  });
});
