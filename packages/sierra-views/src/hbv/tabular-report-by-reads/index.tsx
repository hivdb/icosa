import React, {ReactElement} from 'react';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import type {SequenceReads} from '@hivdb/bio/sequence-reads';

import ConfigContext from '@hivdb/sierra-ui/config-context';
import SeqReadsAnalysisLayout from
  '@hivdb/sierra-ui/seqreads-analysis-layout';
import useExtendVariables from '../use-extend-variables';
import useAddParams from '@hivdb/sierra-ui/seqreads-loader/use-add-params';

import getQuery from './query.graphql';
import SeqTabularReports from './reports';

import {subOptions} from './sub-options';

export {subOptions};

/** Props of {@link TabularReportByReadsContainer} */
interface TabularReportByReadsProps {
  children: Set<number> | null;
  allSequenceReads: SequenceReads[];
  onFinish: () => void;
  patternsTo: string;
}

/**
 * Render tabular reports for sequence reads.
 *
 * @param props - {@link TabularReportByReadsProps} with data and callbacks.
 * @returns Rendered tabular report component.
 */
export default function TabularReportByReadsContainer({
  children,
  allSequenceReads,
  onFinish,
  patternsTo
}: TabularReportByReadsProps): ReactElement | null {
  const [config, isConfigPending] = ConfigContext.use();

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

  const handleExtendVariables = useExtendVariables({config});

  const curSubOptions = React.useMemo(
    () => subOptions.filter((_, idx) => children?.has(idx)),
    [children]
  );

  if (isConfigPending || isPending || !client) {
    return null;
  }

  return (
    <SeqReadsAnalysisLayout
      query={getQuery(curSubOptions)}
      client={client}
      allSequenceReads={allSeqReadsWithParams ?? []}
      currentSelected={{
        index: 0,
        name: allSeqReadsWithParams?.[0]?.name ?? 'Reads 1'
      }}
      renderPartialResults={false}
      lazyLoad={false}
      extraParams={`
     $includeGenes: [EnumGene!]!,
   `}
      onExtendVariables={handleExtendVariables}
    >
      {props => (
        <SeqTabularReports
          config={config}
          onFinish={onFinish}
          patternsTo={patternsTo}
          {...props}>
        {children}
      </SeqTabularReports>
      )}
    </SeqReadsAnalysisLayout>
  );
}

