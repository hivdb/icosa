import React from 'react';
import type { ObservePayload } from '@hivdb/hooks/use-scroll-observer';

import {
  ReportHeader,
  ValidationReport,
  SeqSummary,
  MutationViewer as MutViewer,
  DRInterpretation,
  DRMutationScores,
  SeqMutationPrevalence,
  AlgComparison
} from '@hivdb/sierra-ui/report';

import useDisabledDrugs from '../use-disabled-drugs';
import type {
  SubtypeStat
} from '@hivdb/sierra-ui/report/seq-mutation-prevalence/types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import {hasCriticalProblem} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {ReportBySequences} from './query.graphql.types';

/** Props of {@link SingleSequenceReport} */
interface SingleSequenceReportProps extends Omit<
  SingleReportProps, 'onObserve' | 'onDisconnect'
> {
  header: string;
  /** Undefined while it is loading */
  sequenceResult?: ReportBySequences;
  includeGenes: string[];
  subtypeStats?: SubtypeStat[];
  config: Readonly<SierraConfig>;
  onObserve: (node: ObservePayload['node']) => void;
  onDisconnect: (node: ObservePayload['node']) => void;
}

/**
 * Render details for a single sequence analysis result.
 */
function SingleSequenceReport({
  includeGenes,
  sequenceResult,
  subtypeStats,
  config: {
    displaySubtype = true,
    displayDRInterpretation = true,
    displayMutationPrevalence = false,
    displayAlgComparison = false,
    displayMutationScores = []
  },
  output,
  header,
  index,
  onObserve,
  onDisconnect
}: SingleSequenceReportProps) {
  const strain = sequenceResult?.strain.name;

  const isCritical = hasCriticalProblem(sequenceResult);

  const disabledDrugs = useDisabledDrugs();

  return (
    <article data-loaded={!!sequenceResult} className={style['sequence-article']}>
      <ReportHeader
        output={output}
        name={header}
        index={index}
        onObserve={({ node }) => onObserve(node)}
        onDisconnect={({ node }) => onDisconnect(node)}
      />
      {sequenceResult ? (
        <>
          <SeqSummary {...sequenceResult} {...{ output, strain, includeGenes }}>
            <SeqSummary.MultilineGeneRange />
            {displaySubtype ? <SeqSummary.Genotype /> : null}
            <SeqSummary.PrettyPairwise />
            <SeqSummary.SDRMs />
          </SeqSummary>
          <MutViewer
            title="Sequence quality assessment"
            viewCheckboxLabel="Collapse genes"
            allGeneSeqs={sequenceResult.alignedGeneSequences}
            defaultView="expansion"
            output={output}
            strain={strain}
          >
            <ValidationReport
              placeholder="There are no known sequence quality issues."
              {...sequenceResult}
              {...{ output, strain }}
            />
          </MutViewer>
          {isCritical || !displayDRInterpretation
            ? null
            : sequenceResult.drugResistance.map((geneDR, idx) => (
                <React.Fragment key={idx}>
                  <DRInterpretation
                    suppressLevels={!displayMutationScores.includes(
                      geneDR.gene.name
                    )}
                    {...{ geneDR, output, disabledDrugs, strain }}
                  />
                  {displayMutationScores.includes(geneDR.gene.name) ? (
                    <DRMutationScores
                      {...{ geneDR, output, disabledDrugs, strain }}
                    />
                  ) : null}
                </React.Fragment>
              ))}
          {!displayMutationPrevalence ? null : (
            <SeqMutationPrevalence
              subtypeStats={subtypeStats ?? []}
              {...sequenceResult}
            />
          )}
          {!displayAlgComparison ? null : (
            <AlgComparison {...sequenceResult} />
          )}
        </>
      ) : null}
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
      sequenceResult: prevResult
    },
    {
      index: nextIndex,
      output: nextOutput,
      onObserve: nextOnObserve,
      header: nextHeader,
      sequenceResult: nextResult
    }
  ) =>
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevHeader === nextHeader &&
    prevResult === nextResult
);
