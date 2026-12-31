import React from 'react';
import { useRouter } from 'found';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import type {FormSubmitState} from '@hivdb/sierra-ui/analyze-forms/types';
import type {SequenceReads} from '@hivdb/bio/sequence-reads';

import ConfigContext from '@hivdb/sierra-ui/config-context';
import SeqReadsAnalysisLayout from
  '@hivdb/sierra-ui/seqreads-analysis-layout';
import useExtendVariables from '../use-extend-variables';
import useAddParams from '@hivdb/sierra-ui/seqreads-loader/use-add-params';

import getQuery, { getExtraParams } from './query.graphql';
import SeqTabularReports from './reports';

import useTabularReportOptions from '../tabular-report/use-options';
import { subOptions } from './sub-options';

export { subOptions };

/**
 * Properties for {@link TabularReportByReadsContainer}.
 */
interface TabularReportByReadsContainerProps {
  /** Set of selected sub option indices */
  children: Set<number> | null;
  /** Uploaded sequence read objects */
  allSequenceReads: SequenceReads[];
  /** Callback invoked when report generation finishes */
  onFinish: () => void;
  /** URL used to generate pattern links */
  patternsTo: string;
  /** Function returning submit state for extension */
  getSubmitState: () => Promise<FormSubmitState>;
}

/**
 * Render HIV tabular report by sequence reads.
 *
 * @param props - {@link TabularReportByReadsContainerProps}
 * @returns Rendered component or `null` while loading
 */
export default function TabularReportByReadsContainer({
  children,
  allSequenceReads,
  onFinish,
  patternsTo,
  getSubmitState
}: TabularReportByReadsContainerProps): React.ReactElement | null {
  const { match } = useRouter();
  const [config, isConfigPending] = ConfigContext.use();

  const [handleExtendVariables, isExtVarPending] = useExtendVariables({
    config,
    getSubmitState
  });

  const [allSeqReadsWithParams, isPending] = useAddParams({
    defaultParams: config?.seqReadsDefaultParams,
    allSequenceReads,
    skip: isConfigPending
  });

  const client = useApolloClient({
    config,
    skip: isConfigPending || isPending,
    payload: allSeqReadsWithParams
  });

  const options = useTabularReportOptions({
    config, match, allSubOptions: subOptions
  });
  const curSubOptions = React.useMemo(
    () => options.filter((_, idx) => children?.has(idx)),
    [options, children]
  );

  if (isConfigPending || isExtVarPending || isPending || !client) {
    return null;
  }

    const firstName = allSeqReadsWithParams?.[0]?.name || '';

    return (
      <SeqReadsAnalysisLayout
        query={getQuery(curSubOptions)}
        client={client}
        allSequenceReads={allSeqReadsWithParams}
        currentSelected={{ index: 0, name: firstName }}
        renderPartialResults={false}
        lazyLoad={false}
        maxPerRequest={3}
        extraParams={getExtraParams()}
        onExtendVariables={handleExtendVariables}
      >
        {props => (
          <SeqTabularReports
            config={config}
            match={match}
            onFinish={onFinish}
            patternsTo={patternsTo}
            {...props}
          >
            {children}
          </SeqTabularReports>
        )}
      </SeqReadsAnalysisLayout>
    );
}
