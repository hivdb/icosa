import React, {ReactElement} from 'react';
import useApolloClient from '../../../use-apollo-client';
import type {SequenceReads} from '../../../seqreads-analysis-layout/types';

import ConfigContext from '../../../config-context';
import SeqReadsAnalysisLayout from
  '../../../seqreads-analysis-layout';
import useExtendVariables from '../use-extend-variables';
import useAddParams from '../../../seqreads-loader/use-add-params';

import getQuery from './query.graphql';
import SeqTabularReports from './reports';

import {subOptions} from './sub-options';

export {subOptions};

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
    defaultParams: config?.seqReadsDefaultParams ?? {},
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
          children={children}
          onFinish={onFinish}
          patternsTo={patternsTo}
          {...props}
        />
      )}
    </SeqReadsAnalysisLayout>
  );
}

