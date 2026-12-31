import React from 'react';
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
import type {
  ReportBySequenceReads, ReportBySequenceReadsRoot
} from './query.graphql.types';
import SingleSeqReadsReport from './single-report';

const pageTitlePrefix = 'Sequence Reads Analysis Report';

/** Get the title: the name of the first result, unless all are printed. */
function getPageTitle(sequenceReadsAnalysis: {name: string}[], output: string): string {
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
type SeqReadsReportsProps = SeqReadsAnalysisArgs<ReportBySequenceReads, ReportBySequenceReadsRoot> & {
  /** Version of the mutation comments */
  cmtVersion?: string;
  output: string;
};

/**
 * Render sequence reads analysis reports with pagination.
 */
const SeqReadsReports: React.FC<SeqReadsReportsProps> = ({
  output,
  cmtVersion,
  antibodies = [],
  drdbLastUpdate,
  loaded,
  allSequenceReads,
  currentSelected,
  sequenceReadsAnalysis,
  fetchAnother
}: SeqReadsReportsProps) => {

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
        <React.Fragment key={idx}>
          <SingleSeqReadsReport
           key={idx}
           inputSequenceReads={inputSeqReads}
           cmtVersion={cmtVersion}
           antibodies={antibodies}
           drdbLastUpdate={drdbLastUpdate}
           sequenceReadsResult={seqReadsResultLookup[inputSeqReads.name]}
           onObserve={onObserve}
           onDisconnect={onDisconnect}
           output={output}
           name={inputSeqReads.name}
           index={idx} />
          {idx + 1 < sequenceReadsAnalysis.length ?
            <PageBreak /> : null}
        </React.Fragment>
      ))}
    </main>
  </>;
};

export default SeqReadsReports;
