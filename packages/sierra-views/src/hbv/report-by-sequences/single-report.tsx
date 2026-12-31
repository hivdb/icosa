import React, {ReactElement, ReactNode} from 'react';

import {
  ReportHeader,
  ValidationReport,
  SeqSummary,
  MutationViewer as MutViewer,
  DRInterpretation,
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
  /** Extra sections shown after the drug resistance reports. */
  children?: ReactNode;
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
  onDisconnect,
  children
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
          {isCritical ? null :
            sequenceResult.drugResistance.map((geneDR, idx) => <React.Fragment key={idx}>
              <DRInterpretation
               suppressLevels
               {...{geneDR, output, strain}} />
            </React.Fragment>)}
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
