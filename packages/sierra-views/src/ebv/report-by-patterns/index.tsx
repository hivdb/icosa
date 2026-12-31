import type {ReactElement} from 'react';
import useExtendVariables from '../use-extend-variables';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';

import ConfigContext from '@hivdb/sierra-ui/config-context';
import PatternLoader from '@hivdb/sierra-ui/pattern-loader';
import PatternAnalysisLayout from
  '@hivdb/sierra-ui/pattern-analysis-layout';
import type {Pattern} from '@hivdb/sierra-ui/analysis-types';
import type {ReportContainerProps, ReportPageProps} from '../../types';

import {useBackToForm} from '../../helpers';
import query from './query.graphql';
import PatternReports from './reports';

/** Props of {@link ReportByPatternsContainer} */
interface ReportByPatternsContainerProps extends ReportContainerProps {
  isPending: boolean;
  patterns: Pattern[];
}

/**
 * Render pattern analysis reports for EBV.
 *
 * @param props - {@link ReportByPatternsContainerProps} for configuration.
 * @returns Rendered pattern analysis layout.
 */
function ReportByPatternsContainer({
  config,
  router,
  match,
  lazyLoad,
  output,
  isPending,
  patterns,
  currentSelected
}: ReportByPatternsContainerProps): ReactElement {

  useBackToForm(!isPending && patterns.length === 0, {match, router});

  const client = useApolloClient({
    payload: patterns,
    config
  });
  const onExtendVariables = useExtendVariables({config});
  return <PatternAnalysisLayout
   query={query}
   client={client}
   patterns={patterns}
   currentSelected={currentSelected}
   renderPartialResults={output !== 'printable'}
   lazyLoad={lazyLoad}
   onExtendVariables={onExtendVariables}>
    {props => (
      <PatternReports
       output={output}
       {...props} />
    )}
  </PatternAnalysisLayout>;

}

/**
 * Wrapper component loading configuration and patterns before rendering.
 *
 * @param props - {@link ReportPageProps} containing routing information.
 * @returns The fully configured pattern report container.
 */
export default function ReportByPatternsContainerWrapper(props: ReportPageProps): ReactElement {
  const {output = 'default'} = props.match.location.query ?? {};
  const lazyLoad = output !== 'printable';
  return (
    <ConfigContext.Consumer>
      {config => (
        <PatternLoader lazyLoad={lazyLoad}>
          {({patterns, isPending, currentSelected}) => (
            <ReportByPatternsContainer
             {...props}
             output={output}
             lazyLoad={lazyLoad}
             isPending={isPending}
             patterns={patterns}
             currentSelected={currentSelected}
             config={config} />
          )}
        </PatternLoader>
      )}
    </ConfigContext.Consumer>
  );
}
