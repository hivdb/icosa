import {ReactElement} from 'react';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import useExtendVariables from '../use-extend-variables';

import {isBigData} from '@hivdb/hooks/big-data';
import {getLocationState} from '@hivdb/sierra-ui/location-state';
import ConfigContext from '@hivdb/sierra-ui/config-context';
import SeqLoader from '@hivdb/sierra-ui/sequence-loader';
import SeqAnalysisLayout from
  '@hivdb/sierra-ui/sequence-analysis-layout';
import type {Sequence} from '@hivdb/sierra-ui/analysis-types';
import type {ReportContainerProps, ReportPageProps} from '../../types';

import {useBackToForm} from '../../helpers';
import query from './query.graphql';
import SeqReports from './reports';

/** Props of {@link ReportBySequencesContainer} */
interface ReportBySequencesContainerProps extends ReportContainerProps {
  sequences: Sequence[];
}

/**
 * Render sequence analysis reports for HBV sequences.
 *
 * @param props - {@link ReportBySequencesContainerProps} with configuration.
 * @returns Rendered sequence analysis layout.
 */
function ReportBySequencesContainer({
  config,
  lazyLoad,
  output,
  sequences,
  currentSelected
}: ReportBySequencesContainerProps): ReactElement {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log(
      'Begin rendering ReportBySequenceContainer',
      (new Date()).getTime()
    );
  }

  const client = useApolloClient({
    payload: sequences,
    config
  });
  const onExtendVariables = useExtendVariables({config});

  return <SeqAnalysisLayout
   query={query}
   client={client}
   sequences={sequences}
   currentSelected={currentSelected}
   renderPartialResults={output !== 'printable'}
   lazyLoad={lazyLoad}
   extraParams={`
     $includeGenes: [EnumGene!]!
   `}
   onExtendVariables={onExtendVariables}>
    {props => (
      <SeqReports
       output={output}
       {...props} />
    )}
  </SeqAnalysisLayout>;

}

/**
 * Wrapper that loads configuration and sequences before rendering reports.
 *
 * @param props - {@link ReportPageProps} containing router and match.
 * @returns The sequence report container.
 */
export default function ReportBySequencesContainerWrapper(props: ReportPageProps): ReactElement {
  const {query} = props.match.location;
  const {output = 'default'} = query ?? {};

  const {sequences} = getLocationState(props.match.location);
  useBackToForm(!isBigData(sequences), props);

  const lazyLoad = output !== 'printable';

  return (
    <ConfigContext.Consumer>
      {config => (
        <SeqLoader lazyLoad={lazyLoad}>
          {({sequences, currentSelected}) => (
            <ReportBySequencesContainer
             {...props}
             output={output}
             lazyLoad={lazyLoad}
             sequences={sequences}
             currentSelected={currentSelected}
             config={config} />
          )}
        </SeqLoader>
      )}
    </ConfigContext.Consumer>
  );
}
