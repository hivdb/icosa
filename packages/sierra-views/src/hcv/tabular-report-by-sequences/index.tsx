import ConfigContext from '@hivdb/sierra-ui/config-context';
import SequenceAnalysisLayout from
  '@hivdb/sierra-ui/sequence-analysis-layout';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import type {Sequence} from '@hivdb/sierra-ui/analysis-types';
import useExtendVariables from '../use-extend-variables';
import query from './query.graphql';
import HCVTabularReports from './reports';
import {subOptions} from './sub-options';

export {subOptions};

/** Props of {@link HCVTabularReportBySequences} */
interface HCVTabularReportBySequencesProps {
  subOptionIndices: number[];
  sequences: Sequence[];
  onFinish: () => void;
  patternsTo: string;
}

/** Request the analysis of the sequences and download the selected reports. */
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
  const onExtendVariables = useExtendVariables({config});

  if (isConfigPending || !client) { return null; }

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
