import type {AnalysisVersions} from '../analysis-types';

import {getFileName, getResults, getSeqName} from './helpers';
import type {AnalysisResults, TabularReport} from './types';

/** Arguments of {@link rawJSON} */
export interface RawJSONParams
  extends AnalysisVersions, AnalysisResults {
  /** list of gene definitions included in the report */
  allGenes: {name: string}[];
}

/**
 * Build a raw JSON representation for each analyzed sequence.
 *
 * @param params - {@link RawJSONParams} containing sequences and metadata.
 * @returns Array of {@link TabularReport} objects each encoding a JSON report.
 */
export default function rawJSON({
  allGenes,
  currentVersion,
  currentProgramVersion,
  sequenceAnalysis,
  sequenceReadsAnalysis
}: RawJSONParams): TabularReport[] {
  const jsons: TabularReport[] = [];
  const seqResults = getResults({sequenceAnalysis, sequenceReadsAnalysis});
  for (const seqResult of seqResults) {
    const seqName = getSeqName(seqResult);
    jsons.push({
      folder: 'raw-json',
      tableName:
        'Raw_' + getFileName(seqName),
      fileExt: '.json',
      mimeType: 'application/json',
      payload: JSON.stringify({
        allGenes,
        currentVersion,
        currentProgramVersion,
        report: seqResult
      }, null, 2)
    });
  }
  return jsons;
}
