import React from 'react';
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
 * Render pattern analysis reports.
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
}: ReportByPatternsContainerProps): React.ReactElement {

  useBackToForm(!isPending && patterns.length === 0, {match, router});

  const client = useApolloClient({
    payload: patterns,
    config
  });
  const onExtendVariables = useExtendVariables({
    config,
    match
  });
  return <PatternAnalysisLayout
   query={query}
   client={client}
   patterns={patterns}
   currentSelected={currentSelected}
   renderPartialResults={output !== 'printable'}
   lazyLoad={lazyLoad}
   extraParams="$drdbVersion: String!, $cmtVersion: String!"
   onExtendVariables={onExtendVariables}>
    {props => (
      <PatternReports
       output={output}
       cmtVersion={config.cmtVersion}
       {...props} />
    )}
  </PatternAnalysisLayout>;

}

/**
 * Wrapper component that loads configuration and patterns before rendering.
 */
export default function ReportByPatternsContainerWrapper(props: ReportPageProps): React.ReactElement {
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
