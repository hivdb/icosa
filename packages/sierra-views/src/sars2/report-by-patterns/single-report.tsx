import React from 'react';
import {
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

import {hasCriticalProblem} from '../../helpers';
import type {SingleReportProps} from '../../types';
import style from '../style.module.scss';

import type {
  ReportByPattern, ReportByPatternRoot
} from './query.graphql.types';

/** Props of {@link SinglePatternReport} */
interface SinglePatternReportProps extends SingleReportProps {
  name: string;
  /** Undefined while it is loading */
  patternResult?: ReportByPattern;
  cmtVersion?: string;
  /** Undefined while they are loading */
  drdbLastUpdate?: ReportByPatternRoot['drdbLastUpdate'];
  antibodies: ReportByPatternRoot['antibodies'];
}

/**
 * Render a single mutation pattern analysis report.
 */
function SinglePatternReport({
  cmtVersion,
  drdbLastUpdate,
  antibodies,
  patternResult,
  output,
  name,
  index,
  onObserve,
  onDisconnect
}: SinglePatternReportProps): React.ReactElement {

  const isCritical = hasCriticalProblem(patternResult);

  const strain = 'SARS2';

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
            <ReportSection
             titleAnnotation={
               <>Last updated on {formatDate(cmtVersion)}</>
             }
             title="Mutation comments">
              <SARS2MutComments {...patternResult} />
            </ReportSection>
            <ReportSection
             className={style['no-page-break']}
             titleAnnotation={
               <>Last updated on {formatDateTime(drdbLastUpdate)}</>
             }
             title="MAb susceptibility summary">
              <AbSuscSummary
               antibodies={antibodies}
               {...patternResult} {...{output}} />
            </ReportSection>
            {/* Additional plasma susceptibility sections omitted */}
            <RefsSection />
          </>}
        </RefContextWrapper>
      </> : null}
    </article>
  );
}

export default SinglePatternReport;
