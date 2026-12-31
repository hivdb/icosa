import React from 'react';
import {useRouter} from 'found';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import type {Sequence} from '@hivdb/sierra-ui/analysis-types';

import ConfigContext from '@hivdb/sierra-ui/config-context';
import SequenceAnalysisLayout from
  '@hivdb/sierra-ui/sequence-analysis-layout';
import useExtendVariables from '../use-extend-variables';

import getQuery, {getExtraParams} from './query.graphql';
import SeqTabularReports from './reports';
import {subOptions} from './sub-options';

export {subOptions};

/** Props of {@link TabularReportBySequencesContainer} */
interface TabularReportBySequencesContainerProps {
  /** indices of selected report sub-options */
  subOptionIndices: number[];
  /** sequences to be analysed */
  sequences: Sequence[];
  /** callback triggered when report generation finishes */
  onFinish: () => void;
  /** prefix used when linking patterns in the report */
  patternsTo: string;
}

/**
 * Render tabular reports for uploaded sequences.
 *
 * @param subOptionIndices - indices of selected report types.
 * @param sequences - sequences to analyse.
 * @param onFinish - callback triggered when processing completes.
 * @param patternsTo - prefix for pattern links inside the reports.
 * @returns JSX layout wrapping {@link SequenceAnalysisLayout} or `null` when
 * the configuration is still pending.
 */
export default function TabularReportBySequencesContainer({
  subOptionIndices,
  sequences,
  onFinish,
  patternsTo
}: TabularReportBySequencesContainerProps): React.ReactElement | null {

  const {match} = useRouter();
  const [config, isConfigPending] = ConfigContext.use();
  const client = useApolloClient({
    config,
    skip: isConfigPending,
    payload: sequences
  });

  const handleExtendVariables = useExtendVariables({
    config,
    match
  });

  const curSubOptions = React.useMemo(
    () => subOptions.filter((_, idx) => subOptionIndices.includes(idx)),
    [subOptionIndices]
  );

  if (isConfigPending || !client) {
    return null;
  }

  const firstSeqName = sequences[0]?.header ?? 'Sequence 1';

  return (
    <SequenceAnalysisLayout
      query={getQuery(curSubOptions)}
      client={client}
      sequences={sequences}
      currentSelected={{index: 0, name: firstSeqName}}
      renderPartialResults={false}
      lazyLoad={false}
      extraParams={getExtraParams(curSubOptions)}
      onExtendVariables={handleExtendVariables}
    >
      {(props) => (
        <SeqTabularReports
          config={config}
          subOptionIndices={subOptionIndices}
          onFinish={onFinish}
          patternsTo={patternsTo}
          {...props}
        />
      )}
    </SequenceAnalysisLayout>
  );

}

