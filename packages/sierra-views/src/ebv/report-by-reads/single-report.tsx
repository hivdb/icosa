import type {ReactElement} from 'react';
import {memo} from 'react';
import {
  // DRInterpretation, DRMutationScores,
  SeqSummary, // MutationStats,
  MutationViewer as MutViewer,
  ValidationReport,
  ReportHeader,
  ReportSection,
  MutationList as MutList,
  RefContextWrapper
} from '@hivdb/sierra-ui/report';

import type {SequenceReads} from '@hivdb/sierra-ui/seqreads-analysis-layout/types';
import {hasCriticalProblem, useCoverages} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {ReportBySequenceReads} from './query.graphql.types';

/** Props of {@link SingleSeqReadsReport} */
interface SingleSeqReadsReportProps extends SingleReportProps {
  inputSequenceReads: Pick<SequenceReads, 'allReads'>;
  name: string;
  /** Undefined while it is loading */
  sequenceReadsResult?: ReportBySequenceReads;
}

/**
 * Render a single sequence-reads analysis report.
 *
 * @param props - {@link SingleSeqReadsReportProps} describing the report.
 * @returns Rendered article element.
 */
function SingleSeqReadsReport({
  inputSequenceReads,
  sequenceReadsResult,
  output,
  name,
  index,
  onObserve,
  onDisconnect
}: SingleSeqReadsReportProps): ReactElement {

  const strain = sequenceReadsResult?.strain.display;

  const isCritical = hasCriticalProblem(sequenceReadsResult);

  const coverages = useCoverages(inputSequenceReads);

  return (
    <article
     data-loaded={!!sequenceReadsResult}
     className={style['seqreads-article']}>
      <ReportHeader
       output={output}
       name={name}
       index={index}
       onObserve={onObserve}
       onDisconnect={onDisconnect} />
      {sequenceReadsResult ? <>
        <RefContextWrapper>
          <SeqSummary {...sequenceReadsResult} output={output}>
            <SeqSummary.DownloadConsensus />
            <SeqSummary.InlineGeneRange />
            <SeqSummary.MedianReadDepth />
            <SeqSummary.MinPositionReads />
            <SeqSummary.MaxMixtureRate />
            <SeqSummary.MinPrevalence />
            <SeqSummary.ThresholdNomogram />
          </SeqSummary>
          <MutViewer {...{
            title: 'Mutation map & quality assessment',
            coverageUpperLimit: Math.min(1000, Math.floor(sequenceReadsResult.readDepthStats.p95 ?? 0)),
            allGeneSeqs: sequenceReadsResult.allGeneSequenceReads,
            coverages,
            output,
            strain
          }}>
            <ValidationReport {...sequenceReadsResult} {...{output, strain}} />
          </MutViewer>
          {isCritical ? null : <>
            <ReportSection
             className={style['no-page-break']}
             title="Mutation list">
              <MutList {...sequenceReadsResult} {...{output, strain}} />
            </ReportSection>
          </>}
        </RefContextWrapper>
      </> : null}
    </article>
  );

}

export default memo(
  SingleSeqReadsReport,
  (
    {
      index: prevIndex,
      output: prevOutput,
      onObserve: prevOnObserve,
      inputSequenceReads: prevInputSeq,
      sequenceReadsResult: prevResult
    },
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      inputSequenceReads: nextInputSeq,
      sequenceReadsResult: nextResult
    }
  ) => (
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevInputSeq === nextInputSeq &&
    prevResult === nextResult
  )
);
