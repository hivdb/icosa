import React from 'react';
import type { ApolloClient } from '@apollo/client';

import PatAnalysisQuery from './query';
import { calcInitOffsetLimit } from '../cumu-query';
import type {
  AnalysisFragment,
  NamedResult,
  RootFields,
  CurrentSelected,
  ExtendVariablesFn,
  Pattern,
  PatternAnalysisArgs
} from '../analysis-types';

/**
 * Properties for {@link PatternAnalysisContainer}.
 */
export interface PatternAnalysisContainerProps<
  Result extends NamedResult,
  Root extends RootFields
> {
  /** GraphQL fragment describing the analysis query. */
  query: AnalysisFragment<Result, Root>;
  /** Additional GraphQL query parameters. */
  extraParams?: string;
  /**
   * List of mutation patterns to analyse. Each pattern contains a name and a
   * list of mutations. Only the array length is used by this component.
   */
  patterns: Pattern[];
  /** Currently selected pattern information. */
  currentSelected: CurrentSelected;
  /** Apollo client instance used for queries. */
  client: ApolloClient;
  /**
   * Callback used to render progress text. Receives current progress and total
   * number of patterns and should return a descriptive string.
   */
  progressText?: (progress: number, total: number) => string;
  /** Function to extend variables before sending to server. */
  onExtendVariables?: ExtendVariablesFn;
  /** Whether queries should load data lazily. */
  lazyLoad: boolean;
  /** Whether partial results should be rendered while loading. */
  renderPartialResults?: boolean;
  /** Child render function receiving query results. */
  children: (args: PatternAnalysisArgs<Result, Root>) => React.ReactNode;
}

/**
 * Container component that prepares pagination parameters for
 * {@link PatAnalysisQuery} and forwards all props.
 *
 * @param props - {@link PatternAnalysisContainerProps} for the component.
 * @returns React element that executes the pattern analysis query.
 */
export default function PatternAnalysisContainer<
  Result extends NamedResult,
  Root extends RootFields
>({
  progressText = (progress, total) =>
    `Running pattern analysis... (${progress}/${total})`,
  onExtendVariables = (vars) => vars,
  renderPartialResults = true,
  ...props
}: PatternAnalysisContainerProps<Result, Root>): React.ReactElement {
  const { currentSelected, patterns, lazyLoad } = props;

  return (
    <PatAnalysisQuery
      {...props}
      progressText={progressText}
      onExtendVariables={onExtendVariables}
      renderPartialResults={renderPartialResults}
      {...calcInitOffsetLimit({
        size: patterns.length,
        curIndex: currentSelected.index,
        lazyLoad,
      })}
    />
  );
}

