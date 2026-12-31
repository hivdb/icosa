import React from 'react';
import {
  ReportHeader,
  ValidationReport,
  SeqSummary,
  MutationViewer as MutViewer,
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

import {hasCriticalProblem} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {
  ReportBySequences, ReportBySequencesRoot
} from './query.graphql.types';

/** Props of {@link SingleSequenceReport} */
interface SingleSequenceReportProps extends SingleReportProps {
  header: string;
  /** Undefined while it is loading */
  sequenceResult?: ReportBySequences;
  cmtVersion?: string;
  /** Undefined while they are loading */
  drdbLastUpdate?: ReportBySequencesRoot['drdbLastUpdate'];
  antibodies: ReportBySequencesRoot['antibodies'];
}

/**
 * Render a single uploaded sequence analysis report.
 *
 * @param props - {@link SingleSequenceReportProps} describing the report.
 * @returns JSX element of the sequence report.
 */
const SingleSequenceReport: React.FC<SingleSequenceReportProps> = ({
  cmtVersion,
  drdbLastUpdate,
  antibodies,
  sequenceResult,
  output,
  header,
  index,
  onObserve,
  onDisconnect
}: SingleSequenceReportProps): React.ReactElement => {

  const strain = sequenceResult?.strain.name;

  const isCritical = hasCriticalProblem(sequenceResult);

  return (
    <article
     data-loaded={!!sequenceResult}
     className={style['sequence-article']}>
      <RefContextWrapper>
        <ReportHeader
         output={output}
         name={header}
         index={index}
         onObserve={onObserve}
         onDisconnect={onDisconnect} />
        {sequenceResult ? <>
          <SeqSummary {...sequenceResult} {...{output, strain}}>
            <SeqSummary.InlineGeneRange />
            <SeqSummary.PrettyPairwise />
            <SeqSummary.PangoLineage />
            <SeqSummary.Genotype />
            <SeqSummary.OutbreakInfo />
          </SeqSummary>
          <MutViewer {...{
            title: 'Mutation map & quality assessment',
            allGeneSeqs: sequenceResult.alignedGeneSequences,
            output,
            strain
          }}>
            <ValidationReport {...sequenceResult} {...{output, strain}} />
          </MutViewer>
          {isCritical ? null : <>
            <ReportSection
             className={style['no-page-break']}
             title="Mutation list">
              <MutList {...sequenceResult} {...{output, strain}} />
            </ReportSection>
            <ReportSection
             titleAnnotation={
               <>Last updated on {formatDate(cmtVersion)}</>
             }
             title="Mutation comments">
              <SARS2MutComments {...sequenceResult} />
            </ReportSection>
            <ReportSection
             className={style['no-page-break']}
             titleAnnotation={
               <>Last updated on {formatDateTime(drdbLastUpdate)}</>
             }
             title="MAb susceptibility summary">
              <AbSuscSummary
               antibodies={antibodies}
               {...sequenceResult}
               {...{output, strain}} />
            </ReportSection>
            {/* Additional susceptibility summaries omitted */}
            <RefsSection />
          </>}
        </> : null}
      </RefContextWrapper>
    </article>
  );
};

export default React.memo(
  SingleSequenceReport,
  (
    {
      index: prevIndex,
      output: prevOutput,
      onObserve: prevOnObserve,
      header: prevHeader,
      sequenceResult: prevResult
    }: SingleSequenceReportProps,
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      header: nextHeader,
      sequenceResult: nextResult
    }: SingleSequenceReportProps
  ) => (
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevHeader === nextHeader &&
    prevResult === nextResult
  )
);
