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
import type { InputVariables } from '../cumu-query/types';
import type { SequenceReads } from './types';
import type {
  AnalysisFragment,
  NamedResult,
  RootFields,
  AnalysisVersions,
  CurrentSelected,
  ExtendVariablesFn,
  ExtVariables,
  SeqReadsAnalysisArgs
} from '../analysis-types';

/** What the query returns */
type QueryData<Result extends NamedResult, Root extends RootFields> =
  Pick<SeqReadsAnalysisArgs<Result>, 'sequenceReadsAnalysis'> & AnalysisVersions & Root;

/** Variables of the query */
type QueryVariables = ExtVariables & {
  allSequenceReads: SequenceReads[];
};

/**
 * Build the GraphQL query for sequence reads analysis.
 *
 * @param fragment - GraphQL fragment describing result fields.
 * @param extraParams - Additional GraphQL variables for the query.
 * @returns GraphQL {@link DocumentNode} object for the query.
 */
function getQuery<
  Result extends NamedResult,
  Root extends RootFields
>(
  fragment: AnalysisFragment<Result, Root>,
  extraParams?: string
): TypedDocumentNode<QueryData<Result, Root>, QueryVariables> {
  return gql`
    query SeqReadsAnalyses(
      $allSequenceReads: [SequenceReadsInput]!
      ${extraParams ? ', ' + extraParams : ''}
    ) {
      __typename
      currentVersion { text, publishDate }
      currentProgramVersion { text, publishDate }
      sequenceReadsAnalysis(sequenceReads: $allSequenceReads) {
        name
        ${includeFragment(fragment, 'SequenceReadsAnalysis')}
      }
      ${includeFragmentIfExist(fragment, 'Root')}
    }
    ${fragment}
  `;
}

/**
 * Props for {@link SeqReadsAnalysisQuery}.
 */
export interface SeqReadsAnalysisQueryProps<
  Result extends NamedResult,
  Root extends RootFields
> {
  /** Currently selected sequence reads info. */
  currentSelected: CurrentSelected;
  /** GraphQL fragment defining the analysis. */
  query: AnalysisFragment<Result, Root>;
  /** Whether to load data lazily. */
  lazyLoad: boolean;
  /** Render partial results while loading. */
  renderPartialResults: boolean;
  /** Additional GraphQL parameters. */
  extraParams?: string;
  /** All sequence reads to analyse. */
  allSequenceReads: SequenceReads[];
  /** Initial offset for pagination. */
  initOffset: number;
  /** Initial limit for pagination. */
  initLimit: number;
  /** Child render function receiving query results. */
  children: (args: SeqReadsAnalysisArgs<Result, Root>) => React.ReactNode;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Progress bar text callback. */
  progressText: (progress: number, total: number) => string;
  /** Whether to display progress bar. */
  showProgressBar: boolean;
  /** Extend variables before query. */
  onExtendVariables: ExtendVariablesFn;
  /** Maximum number of items per request. */
  maxPerRequest?: number;
}

/**
 * Component running sequence reads analysis cumulatively and rendering results.
 *
 * @param props - {@link SeqReadsAnalysisQueryProps} for the component.
 * @returns React element with loader, progress bar and children output.
 */
export default function SeqReadsAnalysisQuery<
  Result extends NamedResult,
  Root extends RootFields
>({
  renderPartialResults,
  currentSelected,
  query: queryFragment,
  lazyLoad,
  extraParams,
  allSequenceReads,
  initOffset,
  initLimit,
  children,
  client,
  progressText,
  showProgressBar,
  onExtendVariables,
  maxPerRequest = 1,
}: SeqReadsAnalysisQueryProps<Result, Root>): React.JSX.Element {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug('Render SeqReadsAnalysisQuery', new Date().getTime());
  }

  const onSeqReadsExtendVariables = React.useCallback(
    (vars: InputVariables<'allSequenceReads', SequenceReads>) => (
      onExtendVariables<QueryVariables>({
        ...vars,
        allSequenceReads: vars.allSequenceReads.map(
          ({allReads, ...seqReads}) => ({
            allReads: allReads.map(({allCodonReads, ...read}) => ({
              // leave out other fields, Sierra refuses them
              allCodonReads: allCodonReads.map(
                ({codon, reads}) => ({codon, reads})
              ),
              ...read
            })),
            ...seqReads
          })
        )
      })
    ),
    [onExtendVariables]
  );

  const { loaded, error, data, extVariables, progressObj, fetchAnother } =
    useCumuQuery({
      query: getQuery(queryFragment, extraParams),
      lazyLoad,
      inputObjs: allSequenceReads,
      initOffset,
      initLimit,
        client,
        currentSelected,
        onExtendVariables: onSeqReadsExtendVariables,
      maxPerRequest,
      mainInputName: 'allSequenceReads',
      inputUniqKeyName: 'name',
      mainOutputName: 'sequenceReadsAnalysis',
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
      sequenceReadsAnalysis = [],
      ...dataMisc
    } = data;

    // The fields of `Root` are there once `loaded` is true
    childNode = children({
      loaded,
      allSequenceReads,
      currentSelected,
      fetchAnother,
      currentVersion,
      currentProgramVersion,
      sequenceReadsAnalysis,
      ...dataMisc,
      extVariables,
    } as SeqReadsAnalysisArgs<Result, Root>);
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

