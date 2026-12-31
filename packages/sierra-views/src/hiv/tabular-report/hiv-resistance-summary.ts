import {
  getResults, getSeqName, joinCols
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {MultiValueRow} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {HIVReportArgs} from './types';

/**
 * Build resistance summary table rows.
 *
 * @param args - Analysis results and configuration.
 * @returns Table definition for export.
 */
export default function resistanceSummary({
  allGenes,
  sequenceReadsAnalysis,
  sequenceAnalysis,
  currentVersion,
  config
}: Pick<
  HIVReportArgs,
  | 'allGenes' | 'sequenceReadsAnalysis' | 'sequenceAnalysis'
  | 'currentVersion' | 'config'
>): TabularReport[] {
  const rows: TableRow[] = [];
  const { geneDisplay } = config;
  const allGeneNames = allGenes.map(({ name }) => name);

  let header: string[] = ['Sequence Name', 'Genes'];

  for (const { drugClasses } of allGenes) {
    for (const { name: dcName, drugs, mutationTypes } of drugClasses) {
      for (const mtype of mutationTypes) {
        if (mtype === 'Other') {
          continue;
        }
        if (mtype === dcName) {
          header.push(mtype);
        }
        else {
          header.push(`${dcName} ${mtype}`);
        }
      }
      for (const { displayAbbr } of drugs) {
        header.push(`${displayAbbr} Score`);
        header.push(`${displayAbbr} Level`);
      }
    }
  }

  header.push('Algorithm Name');
  header.push('Algorithm Version');
  header.push('Algorithm Date');

  for (const seqResult of getResults({
    sequenceAnalysis, sequenceReadsAnalysis
  })) {
    const {
      availableGenes: genes,
      drugResistance: geneDRs
    } = seqResult;
    const row: MultiValueRow = {
      'Sequence Name': getSeqName(seqResult),
      'Genes': genes
        .filter(({ name }) => allGeneNames.includes(name))
        .map(({ name }) => geneDisplay[name] || name),
      'Algorithm Name': currentVersion?.family,
      'Algorithm Version': currentVersion?.version,
      'Algorithm Date': currentVersion?.publishDate
    };

    for (const { mutationsByTypes, drugScores } of geneDRs) {
      for (const { drugClass, mutationType, mutations } of mutationsByTypes) {
        if (mutationType === 'Other') {
          continue;
        }
        let mutTypeHdr;
        if (mutationType === drugClass!.name) {
          mutTypeHdr = mutationType;
        }
        else {
          mutTypeHdr = `${drugClass!.name} ${mutationType}`;
        }
        row[mutTypeHdr] = mutations.map(({ text }) => text);
      }
      for (const {
        drug: { displayAbbr },
        score,
        level
      } of drugScores) {
        row[`${displayAbbr} Score`] = `${score}`;
        row[`${displayAbbr} Level`] = `${level}`;
      }
    }
    rows.push(joinCols(row));
  }
  return [{ tableName: 'resistanceSummaries', header, rows }];
}
