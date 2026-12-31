import gql from 'graphql-tag';
import type {Match, Router} from 'found';

import StatTable from './stat-table';
import ValidationReport, {ValidationResult} from '../validation-report';
// import StatHistogram from './stat-histogram';
import config from '../../config';

import type {SitesType} from './types';
import style from './style.module.scss';

/** The part of a query that this component needs */
export const query = gql`
  fragment SequenceReadsHistogramQuery on SequenceReadsAnalysis {
    histogram(
      binTicks: [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5]
    ) {
      numPositions
    ${config.mutStatTableColumns.filter(({query}) => !!query)
    .map(({name, query}) => (
      `${name}: ${query} { percentStart, percentStop, count }`
    )).join('\n')}
    }
  }
`;

/** Columns of the table, named in `config.mutStatTableColumns` */
export type HistogramColumn =
  'sarsUsualSites' | 'sarsrUsualSites' | 'unusualSites' | 'stopCodonSites';

/** Result of {@link query} */
type Histogram = {numPositions: number} & Record<HistogramColumn, SitesType>;

const EMPTY_HISTOGRAM: Histogram = {
  numPositions: 0,
  sarsUsualSites: [],
  sarsrUsualSites: [],
  unusualSites: [],
  stopCodonSites: []
};

/** Props of {@link MutationStats} */
export interface MutationStatsProps {
  /** Histogram data for the statistics table. */
  histogram?: Histogram;
  /** Currently selected minimum prevalence cutoff. */
  minPrevalence?: number;
  /** Validation results for the sequence reads. */
  validationResults?: ValidationResult[];
  /** Router used to navigate when cutoff is changed. */
  router: Pick<Router, 'push'>;
  /** Match object describing current location. */
  match: Pick<Match, 'location'>;
}

/**
 * Display mutation statistics alongside validation results.
 *
 * @param props - {@link MutationStatsProps} data and navigation helpers.
 * @returns A section containing mutation statistics table and validation report.
 */
export default function MutationStats({
  histogram = EMPTY_HISTOGRAM,
  minPrevalence: curCutoff,
  match,
  router,
  validationResults
}: MutationStatsProps) {
  return (
    <section className={style['report-mutation-stats']}>
      <h2>Multi-threshold mutation summary table</h2>
      <div className={style['report-mutation-stats-inner']}>
        <StatTable<HistogramColumn>
          {...histogram}
          {...{match, router}}
          currentCutoff={curCutoff ?? 0}
        />
        <ValidationReport
          validationResults={validationResults ?? []}
          placeholder="No validation issue was found for the sequence reads."
        />
      </div>
    </section>
  );
}
