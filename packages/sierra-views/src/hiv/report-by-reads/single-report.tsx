import React from 'react';

import {
  SeqSummary,
  MutationViewer as MutViewer,
  ValidationReport,
  ReportHeader,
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
  includeGenes: string[];
  subtypeStats?: SubtypeStat[];
  config: Readonly<SierraConfig>;
}

/**
 * Render details for a single sequence reads analysis.
 */
function SingleSeqReadsReport({
  includeGenes,
  inputSequenceReads,
  sequenceReadsResult,
  subtypeStats,
  config: {
    displaySubtype = true,
    displayDRInterpretation = true,
    displayMutationPrevalence = false,
    displayAlgComparison = false,
    displayMutationScores = []
  },
  output,
  name,
  index,
  onObserve,
  onDisconnect
}: SingleSeqReadsReportProps) {
  const strain = sequenceReadsResult?.strain.display;

  const coverages = useCoverages(inputSequenceReads);
  const isCritical = hasCriticalProblem(sequenceReadsResult);

  const disabledDrugs = useDisabledDrugs();

  return (
    <article data-loaded={!!sequenceReadsResult} className={style['seqreads-article']}>
        <ReportHeader
          output={output}
          name={name}
          index={index}
          onObserve={onObserve}
          onDisconnect={onDisconnect}
        />
      {sequenceReadsResult ? (
        <>
          <SeqSummary {...sequenceReadsResult} {...{ output, strain, includeGenes }}>
            <SeqSummary.DownloadConsensus />
            <SeqSummary.MultilineGeneRange />
            <SeqSummary.MedianReadDepth />
            {displaySubtype ? <SeqSummary.Subtype /> : null}
            <SeqSummary.MinPositionReads />
            <SeqSummary.MaxMixtureRate />
            <SeqSummary.MinPrevalence />
            <SeqSummary.ThresholdNomogram />
            <SeqSummary.SDRMs />
          </SeqSummary>
          <MutViewer
            title="Sequence quality assessment"
            coverageUpperLimit={Math.min(1000, Math.floor(sequenceReadsResult.readDepthStats.p95 ?? 0))}
            allGeneSeqs={sequenceReadsResult.allGeneSequenceReads}
            defaultView="expansion"
            coverages={coverages}
            output={output}
            strain={strain}
          >
            <ValidationReport
              placeholder="There are no known sequence quality issues."
              {...sequenceReadsResult}
              {...{ output, strain }}
            />
          </MutViewer>
          {isCritical || !displayDRInterpretation
            ? null
            : sequenceReadsResult.drugResistance.map((geneDR, idx) => (
                <React.Fragment key={idx}>
                  <DRInterpretation {...{ geneDR, output, disabledDrugs, strain }} />
                  {displayMutationScores.includes(geneDR.gene.name) ? (
                    <DRMutationScores {...{ geneDR, output, disabledDrugs, strain }} />
                  ) : null}
                </React.Fragment>
              ))}
          {!displayMutationPrevalence ? null : (
            <SeqMutationPrevalence
              subtypeStats={subtypeStats ?? []}
              {...sequenceReadsResult}
            />
          )}
          {!displayAlgComparison ? null : (
            <AlgComparison {...sequenceReadsResult} />
          )}
        </>
      ) : null}
    </article>
  );
}

export default React.memo(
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
  ) =>
    prevIndex === nextIndex &&
    prevOutput === nextOutput &&
    prevOnObserve === nextOnObserve &&
    prevInputSeq === nextInputSeq &&
    prevResult === nextResult
);
