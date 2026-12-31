import React from 'react';
import type { ApolloClient } from '@apollo/client';

import SeqReadsAnalysisQuery from './query';
import { calcInitOffsetLimit } from '../cumu-query';
import type { SequenceReads } from './types';
import type {
  AnalysisFragment,
  NamedResult,
  RootFields,
  CurrentSelected,
  ExtendVariablesFn,
  SeqReadsAnalysisArgs
} from '../analysis-types';

/** Context providing all sequence reads to children components. */
const SeqReadsContext = React.createContext<{ allSequenceReads?: SequenceReads[] }>({});

/**
 * Properties for {@link SeqReadsAnalysisContainer}.
 */
export interface SeqReadsAnalysisContainerProps<
  Result extends NamedResult,
  Root extends RootFields
> {
  /** GraphQL fragment describing the analysis query. */
  query: AnalysisFragment<Result, Root>;
  /** Additional GraphQL query parameters. */
  extraParams?: string;
  /** All sequence reads to analyse. */
  allSequenceReads: SequenceReads[];
  /** Currently selected sequence information. */
  currentSelected: CurrentSelected;
  /** Apollo client instance. */
  client: ApolloClient;
  /** Text callback for progress bar. */
  progressText?: (progress: number, total: number) => string;
  /** Extend variables before query. */
  onExtendVariables?: ExtendVariablesFn;
  /** Whether to lazy load results. */
  lazyLoad: boolean;
  /** Render partial results while loading. */
  renderPartialResults?: boolean;
  /** Maximum items per request. */
  maxPerRequest?: number;
  /** Number of items to load quickly on initial render. */
  quickLoadLimit?: number;
  /** Render prop for child elements. */
  children: (args: SeqReadsAnalysisArgs<Result, Root>) => React.ReactNode;
}

/**
 * Container component providing context and pagination for sequence reads
 * analysis queries.
 *
 * @param props - {@link SeqReadsAnalysisContainerProps} for the component.
 * @returns React element wrapping {@link SeqReadsAnalysisQuery}.
 */
function SeqReadsAnalysisContainer<
  Result extends NamedResult,
  Root extends RootFields
>({
  progressText = (progress, total) =>
    `Running sequence reads analysis... (${progress}/${total})`,
  onExtendVariables = (vars) => vars,
  renderPartialResults = true,
  quickLoadLimit = 2,
  ...props
}: SeqReadsAnalysisContainerProps<Result, Root>) {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.debug('render SeqReadsAnalysisContainer', new Date().getTime());
  }

  const {
    query,
    allSequenceReads,
    currentSelected,
    extraParams,
    client,
    lazyLoad,
    maxPerRequest,
    children,
  } = props;

  return (
    <SeqReadsContext.Provider value={{ allSequenceReads }}>
      <SeqReadsAnalysisQuery
        query={query}
        lazyLoad={lazyLoad}
        currentSelected={currentSelected}
        showProgressBar={!renderPartialResults}
        extraParams={extraParams}
        client={client}
        progressText={progressText}
        onExtendVariables={onExtendVariables}
        renderPartialResults={renderPartialResults}
        allSequenceReads={allSequenceReads}
        maxPerRequest={maxPerRequest}
        {...calcInitOffsetLimit({
          size: allSequenceReads.length,
          curIndex: currentSelected.index,
          lazyLoad,
          quickLoadLimit,
        })}
      >
        {children}
      </SeqReadsAnalysisQuery>
    </SeqReadsContext.Provider>
  );
};

SeqReadsAnalysisContainer.SequenceReadsConsumer = SeqReadsContext.Consumer;

export default SeqReadsAnalysisContainer;
export { SeqReadsContext };

