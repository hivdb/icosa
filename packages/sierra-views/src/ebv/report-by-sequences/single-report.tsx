import type {ReactElement} from 'react';
import {memo} from 'react';

import {
  ReportHeader,
  ValidationReport,
  SeqSummary,
  MutationViewer as MutViewer,
  ReportSection,
  MutationList as MutList,
  RefContextWrapper
} from '@hivdb/sierra-ui/report';

import {hasCriticalProblem} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {ReportBySequences} from './query.graphql.types';

/** Props of {@link SingleSequenceReport} */
interface SingleSequenceReportProps extends SingleReportProps {
  header: string;
  /** Undefined while it is loading */
  sequenceResult?: ReportBySequences;
}

/**
 * Render a single sequence analysis report.
 *
 * @param props - {@link SingleSequenceReportProps} describing the report.
 * @returns Rendered article element.
 */
function SingleSequenceReport({
  sequenceResult,
  output,
  header,
  index,
  onObserve,
  onDisconnect
}: SingleSequenceReportProps): ReactElement {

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
          </>}
        </> : null}
      </RefContextWrapper>
    </article>
  );

}

export default memo(
  SingleSequenceReport,
  (
    {
      index: prevIndex,
      output: prevOutput,
      onObserve: prevOnObserve,
      header: prevHeader,
      sequenceResult: prevResult
    },
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      header: nextHeader,
      sequenceResult: nextResult
    }
  ) => (
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevHeader === nextHeader &&
    prevResult === nextResult
  )
);
