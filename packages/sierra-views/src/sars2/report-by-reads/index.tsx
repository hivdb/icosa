import React from 'react';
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

/**
 * Render sequence read analysis reports.
 *
 * @param props - {@link ReportByReadsContainerProps} configuration.
 * @returns Rendered layout for sequence read reports.
 */
function ReportByReadsContainer({
  config,
  match,
  lazyLoad,
  output,
  allSequenceReads,
  currentSelected
}: ReportByReadsContainerProps): React.ReactElement {
  const client = useApolloClient({
    payload: allSequenceReads,
    config
  });
  const onExtendVariables = useExtendVariables({
    config,
    match
  });

  return <SeqReadsAnalysisLayout
   query={query}
   client={client}
   allSequenceReads={allSequenceReads}
   currentSelected={currentSelected}
   renderPartialResults={output !== 'printable'}
   lazyLoad={lazyLoad}
   extraParams="$drdbVersion: String!, $cmtVersion: String!"
   onExtendVariables={onExtendVariables}>
    {props => (
      <SeqReadsReports
       cmtVersion={config.cmtVersion}
       output={output}
       {...props} />
    )}
  </SeqReadsAnalysisLayout>;

}

/**
 * Wrapper to load configuration and sequence reads before rendering.
 *
 * @param props - {@link ReportPageProps} with routing information.
 * @returns The reads report container.
 */
export default function ReportByReadsContainerWrapper(props: ReportPageProps): React.ReactElement {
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
