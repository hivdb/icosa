import React from 'react';
import type { ApolloClient } from '@apollo/client';

import SeqAnalysisQuery from './query';
import { calcInitOffsetLimit } from '../cumu-query';
import type {
  AnalysisFragment,
  SequenceResult,
  RootFields,
  CurrentSelected,
  ExtendVariablesFn,
  Sequence,
  SequenceAnalysisArgs
} from '../analysis-types';

/**
 * Properties for {@link SequenceAnalysisContainer}.
 */
export interface SequenceAnalysisContainerProps<
  Result extends SequenceResult,
  Root extends RootFields
> {
  /** GraphQL fragment describing the analysis query. */
  query: AnalysisFragment<Result, Root>;
  /** Additional GraphQL parameters. */
  extraParams?: string;
  /** List of sequences to analyse. */
  sequences: Sequence[];
  /** Currently selected sequence info. */
  currentSelected: CurrentSelected;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Progress text generator. */
  progressText?: (progress: number, total: number) => string;
  /** Extend variables before query. */
  onExtendVariables?: ExtendVariablesFn;
  /** Whether to lazy load results. */
  lazyLoad: boolean;
  /** Render partial results while loading. */
  renderPartialResults?: boolean;
  /** Maximum number per request. */
  maxPerRequest?: number;
  /** Number of items to load quickly. */
  quickLoadLimit?: number;
  /** Render prop receiving query results. */
  children: (args: SequenceAnalysisArgs<Result, Root>) => React.ReactNode;
}

/**
 * Container component for running sequence analysis queries with pagination.
 *
 * @param props - {@link SequenceAnalysisContainerProps} for the component.
 * @returns React element wrapping {@link SeqAnalysisQuery}.
 */
function SequenceAnalysisContainer<
  Result extends SequenceResult,
  Root extends RootFields
>({
  progressText = (progress, total) =>
    `Running sequence analysis... (${progress}/${total})`,
  onExtendVariables = (vars) => vars,
  renderPartialResults = true,
  quickLoadLimit = 2,
  ...props
}: SequenceAnalysisContainerProps<Result, Root>) {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug('render SequenceAnalysisContainer', new Date().getTime());
  }

  const {
    query,
    sequences,
    currentSelected,
    extraParams,
    client,
    lazyLoad,
    maxPerRequest,
    children,
  } = props;

    return (
      <SeqAnalysisQuery
        query={query}
        lazyLoad={lazyLoad}
        quickLoadLimit={quickLoadLimit}
        renderPartialResults={renderPartialResults}
        currentSelected={currentSelected}
        showProgressBar={!renderPartialResults}
        extraParams={extraParams}
        client={client}
        progressText={progressText}
        onExtendVariables={onExtendVariables}
        sequences={sequences}
        maxPerRequest={maxPerRequest}
        {...calcInitOffsetLimit({
          size: sequences.length,
          curIndex: currentSelected.index,
          lazyLoad,
          quickLoadLimit,
        })}
      >
        {children}
      </SeqAnalysisQuery>
    );
  };

export default SequenceAnalysisContainer;