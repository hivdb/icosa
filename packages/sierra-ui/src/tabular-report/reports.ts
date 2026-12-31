import {makeZip, makeDownload} from '@hivdb/files/download';
import {csvStringify} from '@hivdb/csv';

import type {TabularReport, TabularReportProcessor} from './types';

export type {TabularReport, TabularReportProcessor} from './types';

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

interface ReportFile extends Pick<TabularReport, 'folder'> {
  fileName: string;
  mimeType: string;
  data: string;
}

/**
 * Custom hook that drives the generation and download of tabular reports.
 *
 * @param props - {@link UseTabularReportsProps} configuring the report generation.
 * @returns Always `null` since this hook has side effects only.
 */
export default function useTabularReports<Props extends object>({
  zipName = 'analysis-reports.zip',
  subOptionProcessors,
  loaded,
  subOptionIndices,
  children,
  onFinish,
  ...props
}: UseTabularReportsProps<Props>): null {
  (async () => {
    if (loaded) {
      const files: ReportFile[] = [];
      for (const idx of (subOptionIndices || children || [])) {
        const processor = subOptionProcessors[idx];
        for (
            const {
              folder,
              tableName,
              header = [],
              rows = [],
              payload,
              fileExt = '.csv',
              mimeType = 'text/csv',
              missing = 'NA'
            }
            of
            // everything is there once `loaded` is true
            await processor(props as object as Props)
          ) {
          let data = payload;
          if (!data) {
            const csvHeader = csvStringify(header);
            const csvRows = rows.map(
              row => csvStringify(row, {missing, header})
            );
            data = (
              `\ufeff${csvHeader}\n${csvRows.join('\n')}`
            );
          }
          files.push({
            folder,
            fileName: `${tableName}${fileExt}`,
            mimeType,
            data
          });
        }
      }
      if (files.length === 1) {
        const [{
          fileName,
          mimeType,
          data
        }] = files;
        makeDownload(fileName, mimeType, data);
      }
      else {
        makeZip(zipName, files);
      }
      onFinish && onFinish();
    }
  })();
  return null;
}
