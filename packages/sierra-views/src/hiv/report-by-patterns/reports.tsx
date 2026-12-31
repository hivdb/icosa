import React from 'react';
import {FaLink} from '@react-icons/all-files/fa/FaLink';
import {FaCheck} from '@react-icons/all-files/fa/FaCheck';

import {useReportPaginator} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {PatternAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
import style from '../style.module.scss';
import PrintHeader from '../print-header';
import type {
  ReportByPattern, ReportByPatternRoot
} from './query.graphql.types';
import SinglePatternReport from './single-report';

const pageTitlePrefix = 'Pattern Analysis Report';

/**
 * Derive the page title based on available pattern analysis data.
 */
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
  config: Readonly<SierraConfig>;
  output: string;
};

/**
 * Component rendering a list of pattern reports.
 */
function PatternReports({
  config,
  output,
  loaded,
  patterns,
  mutationPrevalenceSubtypes,
  currentSelected,
  patternAnalysis,
  fetchAnother
}: PatternReportsProps) {
    const clickTransition = React.useRef<HTMLSpanElement>(null);
    const onCopy = React.useCallback(
      () => {
        navigator.clipboard.writeText(window.location.href);
        if (clickTransition.current) {
          clickTransition.current.dataset.onclick = '';
          setTimeout(() => {
            delete clickTransition.current!.dataset.onclick;
          }, 10000);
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
      <PrintHeader /> :
      paginator
    }
    <main className={style.main} data-loaded={loaded}>
      {patterns.map((pat, idx) => (
        <React.Fragment key={idx}>
            <SinglePatternReport
             key={idx}
             config={config}
             patternResult={patResultLookup[pat.name]}
             subtypeStats={mutationPrevalenceSubtypes}
             onObserve={onObserve}
             onDisconnect={onDisconnect}
             output={output}
             name={pat.name}
             index={idx} />
          {idx + 1 < patternAnalysis.length ?
            <PageBreak /> : null}
        </React.Fragment>
      ))}
    </main>
  </>;
}

export default PatternReports;
