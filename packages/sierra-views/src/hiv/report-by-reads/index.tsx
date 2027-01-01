import useExtendVariables from '../use-extend-variables';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';

import {isBigData} from '@hivdb/hooks/big-data';
import {getLocationState} from '@hivdb/sierra-ui/location-state';
import ConfigContext from '@hivdb/sierra-ui/config-context';
import SeqReadsLoader from '@hivdb/sierra-ui/seqreads-loader';
import SeqReadsAnalysisLayout from
  '@hivdb/sierra-ui/seqreads-analysis-layout';
import type {SequenceReads} from '@hivdb/sierra-ui/seqreads-analysis-layout/types';
import type {ReportContainerProps, ReportPageProps} from '../../types';

import {useBackToForm} from '../../helpers';
import query from './query.graphql';
import SeqReadsReports from './reports';

/** Props of {@link ReportByReadsContainer} */
interface ReportByReadsContainerProps extends ReportContainerProps {
  allSequenceReads: SequenceReads[];
}

/** Request the analysis of the sequence reads and show the reports. */
function ReportByReadsContainer({
  config,
  lazyLoad,
  output,
  allSequenceReads,
  currentSelected
}: ReportByReadsContainerProps) {
  const client = useApolloClient({
    payload: allSequenceReads,
    config
  });
  const [onExtendVariables, isVarsPending] = useExtendVariables({config});

  return isVarsPending ? null : <SeqReadsAnalysisLayout
   query={query}
   client={client}
   quickLoadLimit={5}
   maxPerRequest={2}
   allSequenceReads={allSequenceReads}
   currentSelected={currentSelected}
   renderPartialResults={output !== 'printable'}
   lazyLoad={lazyLoad}
   extraParams={`
     $includeGenes: [EnumGene!]!,
     $algorithms: [ASIAlgorithm!],
     $customAlgorithms: [CustomASIAlgorithm!]
   `}
   onExtendVariables={onExtendVariables}>
    {props => (
      <SeqReadsReports
       config={config}
       output={output}
       {...props} />
    )}
  </SeqReadsAnalysisLayout>;

}

/** The page with the reports about the sequence reads of the input form */
export default function ReportByReadsContainerWrapper(props: ReportPageProps) {
  const {query} = props.match.location;
  const {output = 'default'} = query ?? {};
  const lazyLoad = output !== 'printable';

  const {allSequenceReads} = getLocationState(props.match.location);
  useBackToForm(!isBigData(allSequenceReads), props);

  return (
    <ConfigContext.Consumer>
      {config => (
        <SeqReadsLoader lazyLoad={lazyLoad}>
          {({allSequenceReads, currentSelected}) => (
            <ReportByReadsContainer
             {...props}
             output={output}
             lazyLoad={lazyLoad}
             allSequenceReads={allSequenceReads}
             currentSelected={currentSelected}
             config={config} />
          )}
        </SeqReadsLoader>
      )}
    </ConfigContext.Consumer>
  );
}
