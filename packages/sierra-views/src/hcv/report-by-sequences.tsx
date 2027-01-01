import React from 'react';

import type {Sequence, SequenceAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import {isBigData} from '@hivdb/hooks/big-data';
import {getLocationState} from '@hivdb/sierra-ui/location-state';
import ConfigContext from '@hivdb/sierra-ui/config-context';
import SeqLoader from '@hivdb/sierra-ui/sequence-loader';
import SequenceAnalysisLayout from '@hivdb/sierra-ui/sequence-analysis-layout';
import {useReportPaginator} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';
import setTitle from '@hivdb/hooks/set-title';
import useApolloClient from '@hivdb/sierra-ui/use-apollo-client';
import useExtendVariables from './use-extend-variables';
import PrintHeader from './print-header';
import SingleSequenceReport from './report-by-sequences/single-report';
import {hasCriticalProblem, useBackToForm} from '../helpers';
import type {ReportContainerProps, ReportPageProps} from '../types';
import query from './sequence-query.graphql';
import type {HCVSequenceReport} from './sequence-query.graphql.types';
import {ResistanceSummary} from './report-sections';
import {classifyGeneMutations} from './drm';
import style from './style.module.scss';

/** Props of {@link SequenceResults} */
type SequenceResultsProps = SequenceAnalysisArgs<HCVSequenceReport> & {output: string};

/** The reports about the sequences */
function SequenceResults({
  sequences, sequenceAnalysis, currentSelected, loaded, fetchAnother, output
}: SequenceResultsProps) {
  setTitle('HCV Sequence Analysis Report');
  const {onObserve, onDisconnect, paginator} = useReportPaginator({
    inputObjs: sequences,
    loaded,
    output,
    currentSelected,
    fetchAnother
  });
  const byHeader: Record<string, HCVSequenceReport | undefined> = Object.fromEntries(
    sequenceAnalysis.map(result => [result.inputSequence.header, result])
  );
  return <>
    {output === 'printable' ?
      <PrintHeader curAnalysis="sequence-analysis" /> : paginator}
    <main className={style.main} data-loaded={loaded}>
      {sequences.map(({header}, idx) => {
        const result = byHeader[header];
        const alignedGeneSequences = classifyGeneMutations(
          result?.alignedGeneSequences || []
        );
        return <React.Fragment key={idx}>
          <SingleSequenceReport
           header={header}
           index={idx}
           output={output}
           sequenceResult={result ? {
             ...result,
             alignedGeneSequences,
             includeGenes: alignedGeneSequences.map(
               ({gene}) => gene.name
             )
           } : undefined}
           onObserve={onObserve}
           onDisconnect={onDisconnect}>
            {result && !hasCriticalProblem(result) ? <ResistanceSummary
             geneSequences={alignedGeneSequences} /> : null}
          </SingleSequenceReport>
          {idx + 1 < sequenceAnalysis.length ? <PageBreak /> : null}
        </React.Fragment>;
      })}
    </main>
  </>;
}

/** Props of {@link AnalyzeSequences} */
interface AnalyzeSequencesProps extends Pick<
  ReportContainerProps, 'config' | 'currentSelected' | 'output'
> {
  sequences: Sequence[];
}

/** Request the analysis of the sequences and show the reports. */
function AnalyzeSequences({
  config, sequences, currentSelected, output
}: AnalyzeSequencesProps) {
  const client = useApolloClient({config, payload: sequences});
  const onExtendVariables = useExtendVariables({config});
  const lazyLoad = output !== 'printable';
  return <SequenceAnalysisLayout
   query={query}
   client={client}
   sequences={sequences}
   currentSelected={currentSelected}
   renderPartialResults={lazyLoad}
   lazyLoad={lazyLoad}
   extraParams="$includeGenes: [EnumGene!]!"
   onExtendVariables={onExtendVariables}>
    {props => <SequenceResults {...props} output={output} />}
  </SequenceAnalysisLayout>;
}

/** The page with the reports about the sequences of the input form */
export default function SequenceReport({match, router}: ReportPageProps) {
  const {sequences} = getLocationState(match.location);
  useBackToForm(!isBigData(sequences), {match, router});
  const {output = 'default'} = match.location.query || {};
  return <ConfigContext.Consumer>
    {config => <SeqLoader lazyLoad={output !== 'printable'}>
      {({sequences, currentSelected}) => <AnalyzeSequences
       config={config}
       sequences={sequences}
       currentSelected={currentSelected}
       output={output} />}
    </SeqLoader>}
  </ConfigContext.Consumer>;
}
