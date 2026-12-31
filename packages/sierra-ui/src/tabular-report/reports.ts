import React from 'react';

import {makeZip, makeDownload} from '@hivdb/files/download';
import {csvStringify} from '@hivdb/csv';

import type {TabularReport, TabularReportProcessor} from './types';

export type {TabularReport, TabularReportProcessor} from './types';

/** Which reports to create */
interface TabularReportsOptions {
  /** name of the zip file when multiple tables generated */
  zipName?: string;
  /** indices of the selected processors */
  subOptionIndices?: Iterable<number> | null;
  /** alternative field used by some callers */
  children?: Iterable<number> | null;
  /** callback invoked after processing completes */
  onFinish?: () => void;
}

/**
 * What the components with tabular reports get: options, and the props which
 * are passed on to the processors. These may be incomplete as long as
 * `loaded` is false.
 */
export type TabularReportsProps<Props extends object> =
  TabularReportsOptions & (
    | ({loaded: true} & Props)
    | ({loaded: false} & Partial<Props>)
  );

/** Props of the hook */
export type UseTabularReportsProps<Props extends object> =
  TabularReportsProps<Props> & {
    /** processors generating tabular report content */
    subOptionProcessors: TabularReportProcessor<Props>[];
  };

/** A report as a file */
interface ReportFile extends Pick<TabularReport, 'folder'> {
  fileName: string;
  mimeType: string;
  data: string;
}

/**
 * Run the selected processors and offer their reports for download: a file, or
 * a ZIP file if there are several.
 */
async function downloadReports<Props extends object>(
  props: UseTabularReportsProps<Props> & {loaded: true}
): Promise<void> {
  const {
    zipName = 'analysis-reports.zip',
    subOptionProcessors,
    subOptionIndices,
    children
  } = props;
  const files: ReportFile[] = [];
  for (const idx of (subOptionIndices || children || [])) {
    const reports = await subOptionProcessors[idx](props);
    for (const {
      folder,
      tableName,
      header = [],
      rows = [],
      payload,
      fileExt = '.csv',
      mimeType = 'text/csv',
      missing = 'NA'
    } of reports) {
      let data = payload;
      if (data === undefined) {
        const csvHeader = csvStringify(header);
        const csvRows = rows.map(
          row => csvStringify(row, {missing, header})
        );
        data = `\ufeff${csvHeader}\n${csvRows.join('\n')}`;
      }
      files.push({folder, fileName: `${tableName}${fileExt}`, mimeType, data});
    }
  }
  if (files.length === 1) {
    const [{fileName, mimeType, data}] = files;
    await makeDownload(fileName, mimeType, data);
  }
  else {
    await makeZip(zipName, files);
  }
}

/**
 * Generate and download tabular reports, once the results are `loaded`.
 *
 * @param props - {@link UseTabularReportsProps} configuring the report generation.
 */
export default function useTabularReports<Props extends object>(
  props: UseTabularReportsProps<Props>
): void {
  const isStarted = React.useRef(false);
  React.useEffect(
    () => {
      if (!props.loaded || isStarted.current) {
        return;
      }
      isStarted.current = true;
      downloadReports(props)
        .catch((error: Error) => {
          console.error(error);
          alert(`Unable to create the reports: ${error.message}`);
        })
        .finally(() => props.onFinish?.());
    },
    [props]
  );
}
