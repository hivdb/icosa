import React from 'react';
import ConfigContext from '../../../utils/config-context';
import SequenceAnalysisLayout from
  '../../../components/sequence-analysis-layout';
import useApolloClient from '../../../utils/use-apollo-client';
import useExtendVariables from '../use-extend-variables';
import query from './query.graphql';
import HCVTabularReports from './reports';
import {subOptions} from './sub-options';

export {subOptions};

interface HCVTabularReportBySequencesProps {
  subOptionIndices: number[];
  sequences: any[];
  onFinish: () => void;
  patternsTo: string;
}

export default function HCVTabularReportBySequences({
  subOptionIndices,
  sequences,
  onFinish,
  patternsTo
}: HCVTabularReportBySequencesProps) {
  const [config, isConfigPending] = ConfigContext.use();
  const client = useApolloClient({
    config,
    skip: isConfigPending,
    payload: sequences
  });
  const onExtendVariables = useExtendVariables({
    config: (config ?? {}) as {allGenes: string[]}
  });

  if (isConfigPending) { return null; }

  return <SequenceAnalysisLayout
   query={query}
   client={client}
   sequences={sequences}
   currentSelected={{index: 0, name: sequences[0]?.header ?? 'Sequence 1'}}
   renderPartialResults={false}
   lazyLoad={false}
   extraParams="$includeGenes: [EnumGene!]!"
   onExtendVariables={onExtendVariables}>
    {props => <HCVTabularReports
     {...props}
     config={config}
     subOptionIndices={subOptionIndices}
     onFinish={onFinish}
     patternsTo={patternsTo} />}
  </SequenceAnalysisLayout>;
}
