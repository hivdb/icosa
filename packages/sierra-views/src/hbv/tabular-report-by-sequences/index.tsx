import { ReactElement } from 'react';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import type {Sequence} from '@hivdb/sierra-ui/analysis-types';

import ConfigContext from '@hivdb/sierra-ui/config-context';
import SequenceAnalysisLayout from
  '@hivdb/sierra-ui/sequence-analysis-layout';
import useExtendVariables from '../use-extend-variables';

import getQuery from './query.graphql';
import SeqTabularReports from './reports';
import {subOptions} from './sub-options';

export {subOptions};

/** Props of {@link TabularReportBySequencesContainer} */
interface TabularReportBySequencesProps {
  subOptionIndices: number[];
  sequences: Sequence[];
  onFinish: () => void;
  patternsTo: string;
}

/**
 * Render tabular reports for sequence analysis.
 *
 * @param props - {@link TabularReportBySequencesProps} data and callbacks.
 * @returns Rendered tabular report layout.
 */
export default function TabularReportBySequencesContainer({
  subOptionIndices,
  sequences,
  onFinish,
  patternsTo
}: TabularReportBySequencesProps): ReactElement | null {
  const [config, isConfigPending] = ConfigContext.use();
  const client = useApolloClient({
    config,
    skip: isConfigPending,
    payload: sequences
  });

  const handleExtendVariables = useExtendVariables({config});

  if (isConfigPending || !client) {
    return null;
  }

  return <SequenceAnalysisLayout
   query={getQuery()}
   client={client}
   sequences={sequences}
   currentSelected={{index: 0, name: sequences[0]?.header ?? 'Sequence 1'}}
   renderPartialResults={false}
   lazyLoad={false}
   extraParams={`
     $includeGenes: [EnumGene!]!
   `}
   onExtendVariables={handleExtendVariables}>
    {props => (
      <SeqTabularReports
       config={config}
       subOptionIndices={subOptionIndices}
       onFinish={onFinish}
       patternsTo={patternsTo}
       {...props} />
    )}
  </SequenceAnalysisLayout>;

}

