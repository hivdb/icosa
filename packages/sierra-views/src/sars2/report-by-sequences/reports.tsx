import React from 'react';
import {useReportPaginator} from '@hivdb/sierra-ui/report';
import PageBreak from '@hivdb/ui/page-break';

import setTitle from '@hivdb/hooks/set-title';

import type {SequenceAnalysisArgs} from '@hivdb/sierra-ui/analysis-types';
import style from '../style.module.scss';
import PrintHeader from '../print-header';
import type {
  ReportBySequences, ReportBySequencesRoot
} from './query.graphql.types';
import SingleSequenceReport from './single-report';

const pageTitlePrefix = 'Sequence Analysis Report';

/** Get the title: the name of the first result, unless all are printed. */
function getPageTitle(sequenceAnalysis: {inputSequence: {header: string}}[], output: string): string {
  let pageTitle;
  if (
    output === 'printable' ||
    sequenceAnalysis.length === 0
  ) {
    pageTitle = `${pageTitlePrefix} Printable Version`;
  }
  else {
    const [{inputSequence: {header}}] = sequenceAnalysis;
    pageTitle = `${pageTitlePrefix}: ${header}`;
  }
  return pageTitle;
}

/** Props of {@link SequenceReports} */
type SequenceReportsProps = SequenceAnalysisArgs<ReportBySequences, ReportBySequencesRoot> & {
  /** Version of the mutation comments */
  cmtVersion?: string;
  output: string;
};

/**
 * Render sequence analysis reports with pagination.
 */
const SequenceReports: React.FC<SequenceReportsProps> = ({
  output,
  antibodies = [],
  cmtVersion,
  drdbLastUpdate,
  loaded,
  sequences,
  currentSelected,
  sequenceAnalysis,
  fetchAnother
}: SequenceReportsProps) => {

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
        <React.Fragment key={idx}>
          <SingleSequenceReport
           key={idx}
           antibodies={antibodies}
           cmtVersion={cmtVersion}
           drdbLastUpdate={drdbLastUpdate}
           sequenceResult={seqResultLookup[header]}
           onObserve={onObserve}
           onDisconnect={onDisconnect}
           output={output}
           header={header}
           index={idx} />
          {idx + 1 < sequenceAnalysis.length ?
            <PageBreak /> : null}
        </React.Fragment>
      ))}
    </main>
  </>;
};

export default SequenceReports;
