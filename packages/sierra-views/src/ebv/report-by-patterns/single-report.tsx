import type {ReactElement} from 'react';
import {memo} from 'react';

import {
  MutationViewer as MutViewer,
  ValidationReport,
  ReportHeader,
  ReportSection,
  MutationList as MutList,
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

  const strain = 'SEV';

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
          {isCritical ? null : <>
            <ReportSection
             className={style['no-page-break']}
             title="Mutation list">
              <MutList {...patternResult} {...{output}} />
            </ReportSection>
          </>}
        </RefContextWrapper>
      </> : null}
    </article>
  );
}

export default memo(SinglePatternReport);
