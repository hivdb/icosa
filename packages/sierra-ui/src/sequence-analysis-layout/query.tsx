import React from 'react';
import gql from 'graphql-tag';
import type { ApolloClient, TypedDocumentNode } from '@apollo/client';
import Loader from '@hivdb/ui/loader';

import SmoothProgressBar from '@hivdb/ui/smooth-progress-bar';
import {
  includeFragment,
  includeFragmentIfExist,
} from '../graphql-helper';

import useCumuQuery from '../cumu-query';
import type {
  AnalysisFragment,
  SequenceResult,
  RootFields,
  AnalysisVersions,
  CurrentSelected,
  ExtendVariablesFn,
  ExtVariables,
  Sequence,
  SequenceAnalysisArgs
} from '../analysis-types';

/** What the query returns */
type QueryData<Result extends SequenceResult, Root extends RootFields> =
  Pick<SequenceAnalysisArgs<Result>, 'sequenceAnalysis'> & AnalysisVersions & Root;

/** Variables of the query */
type QueryVariables = ExtVariables & {
  sequences: Sequence[];
};

/**
 * Build the GraphQL query for sequence analyses.
 *
 * @param fragment - GraphQL fragment containing fields for the analysis.
 * @param extraParams - Extra parameters to append to the query.
 * @returns GraphQL {@link DocumentNode} for the request.
 */
function getQuery<
  Result extends SequenceResult,
  Root extends RootFields
>(
  fragment: AnalysisFragment<Result, Root>,
  extraParams?: string
): TypedDocumentNode<QueryData<Result, Root>, QueryVariables> {
  return gql`
    query SequenceAnalyses(
      $sequences: [UnalignedSequenceInput]!
      ${extraParams ? ', ' + extraParams : ''}
    ) {
      __typename
      currentVersion { text, publishDate }
      currentProgramVersion { text, publishDate }
      sequenceAnalysis(sequences: $sequences) {
        inputSequence { header }
        ${includeFragment(fragment, 'SequenceAnalysis')}
      }
      ${includeFragmentIfExist(fragment, 'Root')}
    }
    ${fragment}
  `;
}

/**
 * Props for {@link SequenceAnalysisQuery}.
 */
export interface SequenceAnalysisQueryProps<
  Result extends SequenceResult,
  Root extends RootFields
> {
  /** Whether to load sequences lazily. */
  lazyLoad: boolean;
  /** Number of items to preload quickly. */
  quickLoadLimit: number;
  /** Render partial results while loading. */
  renderPartialResults: boolean;
  /** Currently selected sequence info. */
  currentSelected: CurrentSelected;
  /** GraphQL fragment describing analysis. */
  query: AnalysisFragment<Result, Root>;
  /** Additional GraphQL parameters. */
  extraParams?: string;
  /** Input sequences for analysis. */
  sequences: Sequence[];
  /** Initial offset for pagination. */
  initOffset: number;
  /** Initial limit for pagination. */
  initLimit: number;
  /** Child render function. */
  children: (args: SequenceAnalysisArgs<Result, Root>) => React.ReactNode;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Progress text callback. */
  progressText: (progress: number, total: number) => string;
  /** Whether to display progress bar. */
  showProgressBar: boolean;
  /** Extend variables before request. */
  onExtendVariables: ExtendVariablesFn;
  /** Maximum items per request. */
  maxPerRequest?: number;
}

/**
 * Execute the sequence analysis query cumulatively and render results.
 *
 * @param props - {@link SequenceAnalysisQueryProps} for the component.
 * @returns React element containing loader, progress bar and rendered children.
 */
export default function SequenceAnalysisQuery<
  Result extends SequenceResult,
  Root extends RootFields
>({
  lazyLoad,
  quickLoadLimit,
  renderPartialResults,
  currentSelected,
  query: queryFragment,
  extraParams,
  sequences,
  initOffset,
  initLimit,
  children,
  client,
  progressText,
  showProgressBar,
  onExtendVariables,
  maxPerRequest = 1,
}: SequenceAnalysisQueryProps<Result, Root>): React.JSX.Element {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug('Render SequenceAnalysisQuery', new Date().getTime());
  }

  const extendVariables: (variables: QueryVariables) => QueryVariables =
    onExtendVariables;

  const { loaded, error, data, extVariables, progressObj, fetchAnother } =
    useCumuQuery({
      query: getQuery(queryFragment, extraParams),
      lazyLoad,
      quickLoadLimit,
      inputObjs: sequences,
      initOffset,
      initLimit,
        client,
        currentSelected,
        onExtendVariables: extendVariables,
      maxPerRequest,
      mainInputName: 'sequences',
      inputUniqKeyName: 'header',
      mainOutputName: 'sequenceAnalysis',
      outputUniqKeyName: 'inputSequence.header',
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
      sequenceAnalysis = [],
      ...dataMisc
    } = data;

    // The fields of `Root` are there once `loaded` is true
    childNode = children({
      loaded,
      sequences,
      currentSelected,
      fetchAnother,
      currentVersion,
      currentProgramVersion,
      sequenceAnalysis,
      ...dataMisc,
      extVariables,
    } as SequenceAnalysisArgs<Result, Root>);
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

