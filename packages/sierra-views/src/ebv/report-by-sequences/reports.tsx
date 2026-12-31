import type {ReactElement} from 'react';
import {Fragment} from 'react';

import {
  useReportPaginator
} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {SequenceAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import style from '../style.module.scss';
import PrintHeader from '../print-header';
import type {ReportBySequences} from './query.graphql.types';
import SingleSequenceReport from './single-report';

const pageTitlePrefix = 'Sequence Analysis Report';

/**
 * Determine the page title for the sequence report.
 *
 * @param sequenceAnalysis - Array of analysis results with sequence headers.
 * @param output - Output mode, e.g. 'printable'.
 * @returns Page title string.
 */
function getPageTitle(
  sequenceAnalysis: {inputSequence: {header: string}}[],
  output: string
): string {
  let pageTitle;
  if (output === 'printable' || sequenceAnalysis.length === 0) {
    pageTitle = `${pageTitlePrefix} Printable Version`;
  }
  else {
    const [{inputSequence: {header}}] = sequenceAnalysis;
    pageTitle = `${pageTitlePrefix}: ${header}`;
  }
  return pageTitle;
}

/** Props of {@link SequenceReports} */
type SequenceReportsProps = SequenceAnalysisArgs<ReportBySequences> & {
  output: string;
};

/**
 * Render sequence analysis reports with pagination.
 *
 * @param props - {@link SequenceReportsProps} containing data and callbacks.
 * @returns Rendered sequence report list.
 */
function SequenceReports({
  output,
  loaded,
  sequences,
  currentSelected,
  sequenceAnalysis,
  fetchAnother
}: SequenceReportsProps): ReactElement {

  const {
    onObserve,
    onDisconnect,
    paginator
  } = useReportPaginator({
    inputObjs: sequences,
    loaded,
    output,
    currentSelected,
    fetchAnother
  });

  const pageTitle = getPageTitle(sequenceAnalysis, output);
  setTitle(pageTitle);

  const seqResultLookup: Record<string, ReportBySequences> = Object.fromEntries(
    sequenceAnalysis.map(result => [result.inputSequence.header, result])
  );

  return <>
    {output === 'printable' ?
      <PrintHeader curAnalysis="sequence-analysis" /> :
      paginator
    }
    <main className={style.main} data-loaded={loaded}>
      {sequences.map(({header}, idx) => (
        <Fragment key={idx}>
          <SingleSequenceReport
           key={idx}
           sequenceResult={seqResultLookup[header]}
           onObserve={onObserve}
           onDisconnect={onDisconnect}
           output={output}
           header={header}
           index={idx} />
          {idx + 1 < sequenceAnalysis.length ? <PageBreak /> : null}
        </Fragment>
      ))}
    </main>
  </>;

}

export default SequenceReports;
