import React from 'react';

import {
  ReportHeader,
  ValidationReport,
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

import type {ReportByPattern} from './query.graphql.types';

/** Props of {@link SinglePatternReport} */
interface SinglePatternReportProps extends SingleReportProps {
  name: string;
  /** Undefined while it is loading */
  patternResult?: ReportByPattern;
  subtypeStats?: SubtypeStat[];
  config: Readonly<SierraConfig>;
}

/**
 * Render a single pattern analysis report card.
 */
function SinglePatternReport({
  patternResult,
  subtypeStats,
  config: {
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
}: SinglePatternReportProps) {

  const isCritical = hasCriticalProblem(patternResult);

  const disabledDrugs = useDisabledDrugs();

  return (
    <article
     key={name}
     data-loaded={!!patternResult}
     className={style['pattern-article']}>
        <ReportHeader
         output={output}
         name={name}
         index={index}
         onObserve={onObserve}
         onDisconnect={onDisconnect} />
      {patternResult ? <>
        <MutViewer
         title="Mutation quality assessment"
         viewCheckboxLabel="Collapse genes"
         noUnseqRegions
         allGeneSeqs={patternResult.allGeneMutations}
         defaultView="expansion"
         output={output}>
          <ValidationReport
           placeholder="There are no known mutation quality issues."
           {...patternResult}
           {...{output}} />
        </MutViewer>
          {isCritical || !displayDRInterpretation ? null :
            patternResult.drugResistance.map((geneDR, idx) => <React.Fragment key={idx}>
              <DRInterpretation
               {...{geneDR, output, disabledDrugs}} />
              {displayMutationScores.includes(geneDR.gene.name) ?
                <DRMutationScores
                 {...{geneDR, output, disabledDrugs}} /> : null}
            </React.Fragment>)}
        {!displayMutationPrevalence ? null :
        <SeqMutationPrevalence
         subtypeStats={subtypeStats ?? []}
         {...patternResult} />}
        {!displayAlgComparison ? null :
        <AlgComparison {...patternResult} />}
      </> : null}
    </article>
  );
}

export default SinglePatternReport;
