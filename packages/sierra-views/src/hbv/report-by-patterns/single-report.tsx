import React, {ReactElement} from 'react';

import {
  MutationViewer as MutViewer,
  ValidationReport,
  ReportHeader,
  DRInterpretation,
  RefContextWrapper
} from '@hivdb/sierra-ui/report';

import {hasCriticalProblem} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {ReportByPattern} from './query.graphql.types';

/** Props of {@link SinglePatternReport} */
interface SinglePatternReportProps extends SingleReportProps {
  name: string;
  /** Undefined while it is loading */
  patternResult?: ReportByPattern;
}

/**
 * Render a single pattern analysis report article.
 *
 * @param props - {@link SinglePatternReportProps} describing the report.
 * @returns Rendered report element.
 */
function SinglePatternReport({
  patternResult,
  output,
  name,
  index,
  onObserve,
  onDisconnect
}: SinglePatternReportProps): ReactElement {

  const isCritical = hasCriticalProblem(patternResult);

  const strain = 'HBV';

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
        <RefContextWrapper>
          <MutViewer
           title="Mutation map & quality assessment"
           noUnseqRegions
           allGeneSeqs={patternResult.allGeneMutations}
           output={output}>
            <ValidationReport {...patternResult} {...{output, strain}} />
          </MutViewer>
          {isCritical ? null :
            patternResult.drugResistance.map((geneDR, idx) => <React.Fragment key={idx}>
              <DRInterpretation
               suppressLevels
               {...{geneDR, output, strain}} />
            </React.Fragment>)}
        </RefContextWrapper>
      </> : null}
    </article>
  );
}

export default SinglePatternReport;
