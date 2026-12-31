import React from 'react';
import {
  SeqSummary,
  MutationViewer as MutViewer,
  ValidationReport,
  ReportHeader,
  ReportSection,
  MutationList as MutList,
  RefsSection,
  RefContextWrapper
} from '@hivdb/sierra-ui/report';

import SARS2MutComments from '../sars2-mutation-comments';
import {
  AbSuscSummary/*,
  CPSuscSummary,
  VPSuscSummary*/
} from '../susc-summary';
import {
  formatDate,
  formatDateTime
} from '../format-date';

import type {SequenceReads} from '@hivdb/sierra-ui/seqreads-analysis-layout/types';
import {hasCriticalProblem, useCoverages} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {
  ReportBySequenceReads, ReportBySequenceReadsRoot
} from './query.graphql.types';

/** Props of {@link SingleSeqReadsReport} */
interface SingleSeqReadsReportProps extends SingleReportProps {
  inputSequenceReads: Pick<SequenceReads, 'allReads'>;
  name: string;
  /** Undefined while it is loading */
  sequenceReadsResult?: ReportBySequenceReads;
  cmtVersion?: string;
  /** Undefined while they are loading */
  drdbLastUpdate?: ReportBySequenceReadsRoot['drdbLastUpdate'];
  antibodies: ReportBySequenceReadsRoot['antibodies'];
}

/**
 * Render a single sequence read analysis report.
 */
/**
 * Render a single sequence read analysis report.
 *
 * @param props - {@link SingleSeqReadsReportProps} describing the report.
 * @returns JSX element rendering read analysis details.
 */
const SingleSeqReadsReport: React.FC<SingleSeqReadsReportProps> = ({
  cmtVersion,
  antibodies,
  drdbLastUpdate,
  inputSequenceReads,
  sequenceReadsResult,
  output,
  name,
  index,
  onObserve,
  onDisconnect
}: SingleSeqReadsReportProps): React.ReactElement => {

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
            <SeqSummary.PangoLineage />
            <SeqSummary.Genotype />
            <SeqSummary.OutbreakInfo />
            <SeqSummary.MinPositionReads />
            <SeqSummary.MaxMixtureRate />
            <SeqSummary.MinPrevalence />
            <SeqSummary.ThresholdNomogram />
          </SeqSummary>
          <MutViewer {...{
            title: 'Mutation map & quality assessment',
            coverageUpperLimit: Math.min(500, Math.floor(sequenceReadsResult.readDepthStats.p95 ?? 0)),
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
            <ReportSection
             titleAnnotation={
               <>Last updated on {formatDate(cmtVersion)}</>
             }
             title="Mutation comments">
              <SARS2MutComments {...sequenceReadsResult} />
            </ReportSection>
            <ReportSection
             className={style['no-page-break']}
             titleAnnotation={
               <>Last updated on {formatDateTime(drdbLastUpdate)}</>
             }
             title="MAb susceptibility summary">
              <AbSuscSummary
               antibodies={antibodies}
               {...sequenceReadsResult}
               {...{output, strain}} />
            </ReportSection>
            {/* Additional sections omitted for brevity */}
            <RefsSection />
          </>}
        </RefContextWrapper>
      </> : null}
    </article>
  );
};

export default React.memo(
  SingleSeqReadsReport,
  (
    {
      index: prevIndex,
      output: prevOutput,
      onObserve: prevOnObserve,
      inputSequenceReads: prevInputSeq,
      sequenceReadsResult: prevResult
    }: SingleSeqReadsReportProps,
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      inputSequenceReads: nextInputSeq,
      sequenceReadsResult: nextResult
    }: SingleSeqReadsReportProps
  ) => (
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevInputSeq === nextInputSeq &&
    prevResult === nextResult
  )
);
