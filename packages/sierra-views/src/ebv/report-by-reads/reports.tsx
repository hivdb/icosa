import type {ReactElement} from 'react';
import {Fragment} from 'react';
import {FaDownload} from '@react-icons/all-files/fa/FaDownload';

import {
  useDownloadCodFreqs,
  useReportPaginator
} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {SeqReadsAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import style from '../style.module.scss';
import PrintHeader from '../print-header';
import type {ReportBySequenceReads} from './query.graphql.types';
import SingleSeqReadsReport from './single-report';

const pageTitlePrefix = 'Sequence Reads Analysis Report';

/**
 * Determine the page title for the reads report.
 *
 * @param sequenceReadsAnalysis - Array of analysis results including sequence names.
 * @param output - Output mode, e.g. 'printable'.
 * @returns Generated page title.
 */
function getPageTitle(
  sequenceReadsAnalysis: {name: string}[],
  output: string
): string {
  let pageTitle;
  if (
    output === 'printable' ||
    sequenceReadsAnalysis.length === 0
  ) {
    pageTitle = `${pageTitlePrefix} Printable Version`;
  }
  else {
    const [{name}] = sequenceReadsAnalysis;
    pageTitle = `${pageTitlePrefix}: ${name}`;
  }
  return pageTitle;
}

/** Props of {@link SeqReadsReports} */
type SeqReadsReportsProps = SeqReadsAnalysisArgs<ReportBySequenceReads> & {
  output: string;
};

/**
 * Render paginated sequence-read analysis reports.
 *
 * @param props - {@link SeqReadsReportsProps} including data and callbacks.
 * @returns Rendered report list.
 */
function SeqReadsReports({
  output,
  loaded,
  allSequenceReads,
  currentSelected,
  sequenceReadsAnalysis,
  fetchAnother
}: SeqReadsReportsProps): ReactElement {

  const numSeqs = allSequenceReads.length;

  const {onDownload} = useDownloadCodFreqs(allSequenceReads);

  const {
    onObserve,
    onDisconnect,
    paginator
  } = useReportPaginator({
    inputObjs: allSequenceReads,
    loaded,
    output,
    currentSelected,
    fetchAnother,
    children: <>
      <useReportPaginator.Button onClick={onDownload}>
        <FaDownload />&nbsp;&nbsp;{numSeqs > 1 ? `All ${numSeqs} ` : null}
        CodFreq File{numSeqs > 1 ? 's' : null}
      </useReportPaginator.Button>
    </>
  });

  const pageTitle = getPageTitle(sequenceReadsAnalysis, output);
  setTitle(pageTitle);

  const seqReadsResultLookup: Record<string, ReportBySequenceReads> = Object.fromEntries(
    sequenceReadsAnalysis.map(result => [result.name, result])
  );

  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log('render SeqReadsReports', (new Date()).getTime());
  }

  return <>
    {output === 'printable' ?
      <PrintHeader curAnalysis="seqreads-analysis" /> :
      paginator
    }
    <main className={style.main} data-loaded={loaded}>
      {allSequenceReads.map((inputSeqReads, idx) => (
        <Fragment key={idx}>
          <SingleSeqReadsReport
           key={idx}
           inputSequenceReads={inputSeqReads}
          sequenceReadsResult={seqReadsResultLookup[inputSeqReads.name]}
          onObserve={onObserve}
          onDisconnect={onDisconnect}
          output={output}
          name={inputSeqReads.name}
          index={idx} />
          {idx + 1 < sequenceReadsAnalysis.length ?
            <PageBreak /> : null}
        </Fragment>
      ))}
    </main>
  </>;

}

export default SeqReadsReports;
