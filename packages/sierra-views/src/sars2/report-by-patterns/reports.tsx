import React from 'react';
import {FaLink} from '@react-icons/all-files/fa/FaLink';
import {FaCheck} from '@react-icons/all-files/fa/FaCheck';

import {useReportPaginator} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {PatternAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import style from '../style.module.scss';
import PrintHeader from '../print-header';
import type {
  ReportByPattern, ReportByPatternRoot
} from './query.graphql.types';
import SinglePatternReport from './single-report';

const pageTitlePrefix = 'Pattern Analysis Report';

function getPageTitle(patternAnalysis: {name: string}[], output: string): string {
  let pageTitle;
  if (
    output === 'printable' ||
    patternAnalysis.length === 0
  ) {
    pageTitle = `${pageTitlePrefix} Printable Version`;
  }
  else {
    const [{name}] = patternAnalysis;
    pageTitle = `${pageTitlePrefix}: ${name}`;
  }
  return pageTitle;
}

type PatternReportsProps = PatternAnalysisArgs<ReportByPattern, ReportByPatternRoot> & {
  /** Version of the mutation comments */
  cmtVersion?: string;
  output: string;
};

/**
 * Render pattern analysis reports with pagination.
 */
function PatternReports({
  cmtVersion,
  output,
  antibodies = [],
  drdbLastUpdate,
  loaded,
  patterns,
  currentSelected,
  patternAnalysis,
  fetchAnother
}: PatternReportsProps): React.ReactElement {
  const clickTransition = React.useRef<HTMLSpanElement>(null);
  const onCopy = React.useCallback(
    () => {
      navigator.clipboard.writeText(
        window.location.href
      );
      if (clickTransition.current) {
        clickTransition.current.dataset.onclick = '';
        setTimeout(
          () => {
            if (clickTransition.current) {
              delete clickTransition.current.dataset.onclick;
            }
          },
          10000
        );
      }
    },
    []
  );

  const {
    onObserve,
    onDisconnect,
    paginator
  } = useReportPaginator({
    inputObjs: patterns,
    loaded,
    output,
    currentSelected,
    fetchAnother,
    children: <>
      <useReportPaginator.Button onClick={onCopy}>
        <span ref={clickTransition} className={style['click-transition']}>
          <FaLink className={style['default']} />
          <FaCheck className={style['onclick']} />
        </span>
        &nbsp;&nbsp;Copy Permanent Link
      </useReportPaginator.Button>
    </>
  });

  const pageTitle = getPageTitle(patternAnalysis, output);
  setTitle(pageTitle);

  const patResultLookup: Record<string, ReportByPattern> = Object.fromEntries(
    patternAnalysis.map(result => [result.name, result])
  );

  return <>
    {output === 'printable' ?
      <PrintHeader curAnalysis="pattern-analysis" /> :
      paginator
    }
    <main className={style.main} data-loaded={loaded}>
      {patterns.map((pat, idx) => (
        <React.Fragment key={idx}>
          <SinglePatternReport
           key={idx}
           cmtVersion={cmtVersion}
           patternResult={patResultLookup[pat.name]}
           onObserve={onObserve}
           onDisconnect={onDisconnect}
           output={output}
           name={pat.name}
           index={idx}
           antibodies={antibodies}
           drdbLastUpdate={drdbLastUpdate} />
          {idx + 1 < patternAnalysis.length ?
            <PageBreak /> : null}
        </React.Fragment>
      ))}
    </main>
  </>;
}

export default PatternReports;
