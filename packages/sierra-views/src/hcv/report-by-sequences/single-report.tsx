import React from 'react';

import {
  ReportHeader,
  ValidationReport,
  SeqSummary,
  MutationViewer as MutViewer,
  RefContextWrapper
} from '@hivdb/sierra-ui/report';

import type {SingleReportProps} from '../../types';
import type {ClassifiedGeneSeq} from '../drm';
import type {HCVSequenceReport} from '../sequence-query.graphql.types';
import style from '../style.module.scss';

/** Result of a sequence with its classified mutations */
type SequenceResult = Omit<HCVSequenceReport, 'alignedGeneSequences'> & {
  alignedGeneSequences:
    ClassifiedGeneSeq<HCVSequenceReport['alignedGeneSequences'][number]>[];
  includeGenes: string[];
};

/** Props of {@link SingleSequenceReport} */
interface SingleSequenceReportProps extends SingleReportProps {
  header: string;
  /** Undefined while it is loading */
  sequenceResult?: SequenceResult;
  children?: React.ReactNode;
}

/** The report about a sequence */
function SingleSequenceReport({
  sequenceResult,
  output,
  header,
  index,
  onObserve,
  onDisconnect,
  children
}: SingleSequenceReportProps) {

  const strain = sequenceResult?.strain.name;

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
            <SeqSummary.Genotype />
            <SeqSummary.PrettyPairwise />
          </SeqSummary>
          <MutViewer {...{
            title: 'Mutation map & quality assessment',
            defaultView: 'expansion',
            allGeneSeqs: sequenceResult.alignedGeneSequences,
            output,
            strain
          }}>
            <ValidationReport {...sequenceResult} {...{output, strain}} />
          </MutViewer>
          {children}
        </> : null}
      </RefContextWrapper>
    </article>
  );

}

export default React.memo(
  SingleSequenceReport,
  (
    {
      index: prevIndex,
      output: prevOutput,
      onObserve: prevOnObserve,
      header: prevHeader,
      sequenceResult: prevResult,
      children: prevChildren
    },
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      header: nextHeader,
      sequenceResult: nextResult,
      children: nextChildren
    }
  ) => (
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevHeader === nextHeader &&
    prevResult === nextResult &&
    prevChildren === nextChildren
  )
);
