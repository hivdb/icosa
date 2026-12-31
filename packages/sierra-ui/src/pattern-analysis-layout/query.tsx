import React from 'react';
import gql from 'graphql-tag';
import type { ApolloClient, TypedDocumentNode } from '@apollo/client';

import Loader from '@hivdb/ui/loader';
import useCumuQuery from '../cumu-query';
import type { InputVariables } from '../cumu-query/types';
import SmoothProgressBar from '@hivdb/ui/smooth-progress-bar';
import {
  includeFragment,
  includeFragmentIfExist,
} from '../graphql-helper';
import type {
  AnalysisFragment,
  NamedResult,
  RootFields,
  AnalysisVersions,
  CurrentSelected,
  ExtendVariablesFn,
  ExtVariables,
  Pattern,
  PatternAnalysisArgs
} from '../analysis-types';

const MAX_PER_REQUEST = 10;

/** What the query returns */
type QueryData<Result extends NamedResult, Root extends RootFields> =
  Pick<PatternAnalysisArgs<Result>, 'patternAnalysis'> & AnalysisVersions & Root;

/** Variables of the query */
type QueryVariables = ExtVariables & {
  patterns: string[][];
  patternNames: string[];
};

/**
 * Build the GraphQL query for pattern analyses.
 *
 * @param fragment - GraphQL fragment containing the result fields.
 * @param extraParams - Additional GraphQL parameters to append.
 * @returns GraphQL {@link DocumentNode} representing the query.
 */
function getQuery<
  Result extends NamedResult,
  Root extends RootFields
>(
  fragment: AnalysisFragment<Result, Root>,
  extraParams?: string
): TypedDocumentNode<QueryData<Result, Root>, QueryVariables> {
  return gql`
    query patternAnalyses(
      $patterns: [[String!]!]!
      $patternNames: [String!]!
      ${extraParams ? ', ' + extraParams : ''}
    ) {
      __typename
      currentVersion { text, publishDate }
      currentProgramVersion { text, publishDate }
      patternAnalysis(patterns: $patterns, patternNames: $patternNames) {
        name
        ${includeFragment(fragment, 'MutationsAnalysis')}
      }
      ${includeFragmentIfExist(fragment, 'Root')}
    }
    ${fragment}
  `;
}

/**
 * Properties for {@link PatternAnalysisQuery}.
 */
export interface PatternAnalysisQueryProps<
  Result extends NamedResult,
  Root extends RootFields
> {
  /** GraphQL fragment defining result selection. */
  query: AnalysisFragment<Result, Root>;
  /** Additional GraphQL query parameters. */
  extraParams?: string;
  /** Patterns to analyse. */
  patterns: Pattern[];
  /** Initial offset for lazy loading. */
  initOffset: number;
  /** Initial limit for lazy loading. */
  initLimit: number;
  /** Render prop called with query results. */
  children: (args: PatternAnalysisArgs<Result, Root>) => React.ReactNode;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Text to display for the progress bar. */
  progressText: (progress: number, total: number) => string;
  /** Whether to show the progress bar. */
  showProgressBar?: boolean;
  /** Function to extend variables before request. */
  onExtendVariables: ExtendVariablesFn;
  /** Whether to render partial results. */
  renderPartialResults?: boolean;
  /** Currently selected pattern. */
  currentSelected: CurrentSelected;
  /** Whether to fetch lazily. */
  lazyLoad?: boolean;
}

/**
 * Execute pattern analysis queries cumulatively and render results using a
 * render prop.
 *
 * @param props - {@link PatternAnalysisQueryProps} for the component.
 * @returns React element showing loader, progress bar and results.
 */
export default function PatternAnalysisQuery<
  Result extends NamedResult,
  Root extends RootFields
>({
  renderPartialResults,
  currentSelected,
  query: queryFragment,
  lazyLoad = false,
  extraParams,
  patterns,
  initOffset,
  initLimit,
  children,
  client,
  progressText,
  showProgressBar = false,
  onExtendVariables,
}: PatternAnalysisQueryProps<Result, Root>): React.JSX.Element {
  const onPatternExtendVariables = React.useCallback(
    ({patterns, ...vars}: InputVariables<'patterns', Pattern>) => (
      onExtendVariables<QueryVariables>({
        ...vars,
        patterns: patterns.map(({mutations}) => mutations),
        patternNames: patterns.map(({name}) => name)
      })
    ),
    [onExtendVariables],
  );

  const { loaded, error, data, progressObj, fetchAnother } = useCumuQuery({
    query: getQuery(queryFragment, extraParams),
    lazyLoad,
    inputObjs: patterns,
    initOffset,
    initLimit,
    client,
    currentSelected,
    onExtendVariables: onPatternExtendVariables,
    maxPerRequest: MAX_PER_REQUEST,
    mainInputName: 'patterns',
    inputUniqKeyName: 'name',
    mainOutputName: 'patternAnalysis',
    outputUniqKeyName: 'name',
  });

  if (error) {
    return <>{`Error! ${error.message}`}</>;
  }

  let progressbar: React.ReactNode = null;
  let childNode: React.ReactNode = null;

  if (loaded || renderPartialResults) {
    const {
      currentVersion,
      currentProgramVersion,
      patternAnalysis = [],
      ...dataMisc
    } = data;

    // The fields of `Root` are there once `loaded` is true
    childNode = children({
      loaded,
      patterns,
      currentSelected,
      fetchAnother,
      currentVersion,
      currentProgramVersion,
      patternAnalysis,
      ...dataMisc,
    } as PatternAnalysisArgs<Result, Root>);
  }

  if (showProgressBar) {
    progressbar = (
      <SmoothProgressBar
        loaded={loaded}
        progressText={progressText}
        {...progressObj}
      />
    );
  }

  return (
    <>
      {(showProgressBar || loaded) ? null : <Loader modal />}
      {progressbar}
      {childNode}
    </>
  );
}

