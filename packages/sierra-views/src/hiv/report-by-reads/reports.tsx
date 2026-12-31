import { FaDownload } from '@react-icons/all-files/fa/FaDownload';
import React from 'react';

import { useDownloadCodFreqs, useReportPaginator } from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {SeqReadsAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import type {SierraConfig} from '@hivdb/sierra-ui/sierra-config';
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
  if (output === 'printable' || sequenceReadsAnalysis.length === 0) {
    pageTitle = `${pageTitlePrefix} Printable Version`;
  }
  else {
    const [{ name }] = sequenceReadsAnalysis;
    pageTitle = `${pageTitlePrefix}: ${name}`;
  }
  return pageTitle;
}

/** Props of {@link SeqReadsReports} */
type SeqReadsReportsProps = SeqReadsAnalysisArgs<ReportBySequenceReads, ReportBySequenceReadsRoot> & {
  config: Readonly<SierraConfig>;
  output: string;
};

/**
 * Render reports for sequence reads analysis with pagination.
 */
function SeqReadsReports({
  config,
  output,
  loaded,
  allSequenceReads,
  mutationPrevalenceSubtypes,
  currentSelected,
  sequenceReadsAnalysis,
  fetchAnother,
  extVariables: { includeGenes = [] }
}: SeqReadsReportsProps) {
  const numSeqs = allSequenceReads.length;

  const { onDownload } = useDownloadCodFreqs(allSequenceReads);

  const { onObserve, onDisconnect, paginator } = useReportPaginator({
    inputObjs: allSequenceReads,
    loaded,
    output,
    currentSelected,
    fetchAnother,
    children: (
      <>
        <useReportPaginator.Button onClick={onDownload}>
          <FaDownload />&nbsp;&nbsp;
          {numSeqs > 1 ? `All ${numSeqs} ` : null}CodFreq File{numSeqs > 1 ? 's' : null}
        </useReportPaginator.Button>
      </>
    )
  });

  const pageTitle = getPageTitle(sequenceReadsAnalysis, output);
  setTitle(pageTitle);

  const seqReadsResultLookup: Record<string, ReportBySequenceReads> = Object.fromEntries(
    sequenceReadsAnalysis.map(result => [result.name, result])
  );

  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.log('render SeqReadsReports', new Date().getTime());
  }

  return (
    <>
      {output === 'printable' ? (
        <PrintHeader curAnalysis="seqreads-analysis" />
      ) : (
        paginator
      )}
      <main className={style.main} data-loaded={loaded}>
        {allSequenceReads.map((inputSeqReads, idx) => (
          <React.Fragment key={idx}>
              <SingleSeqReadsReport
                key={idx}
                includeGenes={includeGenes}
                inputSequenceReads={inputSeqReads}
                sequenceReadsResult={seqReadsResultLookup[inputSeqReads.name]}
                subtypeStats={mutationPrevalenceSubtypes}
                onObserve={onObserve}
                onDisconnect={onDisconnect}
                config={config}
                output={output}
                name={inputSeqReads.name}
                index={idx}
              />
            {idx + 1 < sequenceReadsAnalysis.length ? <PageBreak /> : null}
          </React.Fragment>
        ))}
      </main>
    </>
  );
}

export default SeqReadsReports;
