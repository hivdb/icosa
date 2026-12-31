import {
  getPermanentLink, getResults, getSeqName, joinCols
} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {MultiValueRow} from '@hivdb/sierra-ui/tabular-report/helpers';
import {formatPercent} from '@hivdb/sierra-ui/tabular-report/helpers';
import type {TableRow, TabularReport} from '@hivdb/sierra-ui/tabular-report/types';

import type {HIVReportArgs} from './types';

/**
 * Convert objects with gene and text fields to "gene:text" strings.
 */
function getObjectText(
  objects: {text: string; gene: {name: string}}[]
): string[] {
  return objects.map(({text, gene: {name}}) => `${name}:${text}`);
}

/**
 * Extract text field from objects.
 */
function getObjectTextNoGene(objects: {text: string}[]): string[] {
  return objects.map(({text}) => text);
}

/**
 * Generate sequence summary tables for tabular reports.
 *
 * @param args - Analysis results and configuration.
 * @returns Table definition for export.
 */
export default function seqSummary({
  allGenes,
  sequenceReadsAnalysis,
  sequenceAnalysis,
  config,
  patternsTo
}: Pick<
  HIVReportArgs,
  | 'allGenes' | 'sequenceReadsAnalysis' | 'sequenceAnalysis'
  | 'config' | 'patternsTo'
>): TabularReport[] {
  const rows: TableRow[] = [];
  const {geneDisplay} = config;
  const mutTypeHeaders = allGenes.flatMap(({name: geneName, drugClasses}) => [
    ...drugClasses.flatMap(({name: dcName, mutationTypes}) => (
      mutationTypes
        .filter(mtype => mtype !== 'Other')
        .map(mtype => mtype === dcName ? mtype : `${dcName} ${mtype}`)
    )),
    `${geneName} Other`
  ]);
  const allGeneNames = allGenes.map(({name}) => name);
  const allDrugClasses = allGenes.flatMap(({drugClasses}) => drugClasses);

  const header = [
    'Sequence Name',
    'Genes',
    ...allGenes.flatMap(({name}) => [`${name} Start`, `${name} End`]),
    'Subtype (%)',
    ...(sequenceReadsAnalysis ? [
      'Median Read Depth'
    ] : []),
    'NA Mixture Rate (%)',
    ...mutTypeHeaders,
    ...allDrugClasses
      .filter(({hasSurveilDrugResistMutations: hasSDRMs}) => hasSDRMs)
      .map(({name}) => `${name} SDRMs`),
    ...allDrugClasses
      .filter(({hasRxSelectedMutations: hasTSMs}) => hasTSMs)
      .map(({name}) => `${name} TSMs`),
    ...(sequenceAnalysis ? [
      'Num Frame Shifts',
      'Frame Shifts'
    ] : []),
    'Num Insertions',
    'Insertions',
    'Num Deletions',
    'Deletions',
    'Num Stop Codons',
    'Stop Codons',
    'Num Ambiguous',
    'Ambiguous',
    'Num Apobec Mutations',
    'Apobec Mutations',
    'Num Unusual Mutations',
    'Unusual Mutations',
    'Permanent Link',
    ...(sequenceReadsAnalysis ? [
      'Minimal Read Depth',
      'NA Mixture Threshold',
      'Mutation Detection Threshold',
      'Applied Mutation Detection Threshold'
    ] : [])
  ];

  for (const seqResult of getResults({
    sequenceAnalysis, sequenceReadsAnalysis
  })) {
    const {
      readDepthStats,
      availableGenes: genes,
      bestMatchingSubtype,
      maxMixtureRate,
      minPrevalence,
      mixtureRate,
      actualMinPrevalence,
      minPositionReads,
      alignedGeneSequences: geneSeqs1,
      allGeneSequenceReads: geneSeqs2,
      drugResistance: geneDRs,
      mutations,
      unusualMutations,
      frameShifts,
      insertions,
      deletions,
      stopCodons,
      ambiguousMutations,
      apobecMutations
    } = seqResult;
    const seqName = getSeqName(seqResult);
    const row: MultiValueRow = {
      'Sequence Name': seqName,
      'Genes': genes
        .filter(({name}) => allGeneNames.includes(name))
        .map(({name}) => geneDisplay[name] || name),
      'Subtype (%)': bestMatchingSubtype?.display || null,
      'Median Read Depth': readDepthStats?.median,
      'NA Mixture Rate (%)': (100 * mixtureRate).toFixed(2),
      'Insertions': getObjectText(insertions),
      'Num Insertions': `${insertions.length}`,
      'Deletions': getObjectText(deletions),
      'Num Deletions': `${deletions.length}`,
      'Stop Codons': getObjectText(stopCodons),
      'Num Stop Codons': `${stopCodons.length}`,
      'Ambiguous': getObjectText(ambiguousMutations),
      'Num Ambiguous': `${ambiguousMutations.length}`,
      'Apobec Mutations': getObjectText(apobecMutations),
      'Num Apobec Mutations': `${apobecMutations.length}`,
      'Unusual Mutations': getObjectText(unusualMutations),
      'Num Unusual Mutations': `${unusualMutations.length}`,

      'Permanent Link': getPermanentLink(
        seqName, getObjectText(mutations), patternsTo
      )
    };
    if (sequenceReadsAnalysis) {
      row['Minimal Read Depth'] = minPositionReads;
      row['NA Mixture Threshold'] = `≤${formatPercent(maxMixtureRate!)}`;
      row['Mutation Detection Threshold'] = `≥${formatPercent(minPrevalence!)}`;
      row['Applied Mutation Detection Threshold'] =
        `${(actualMinPrevalence! * 100).toFixed(1)}%`;
    }
    if (frameShifts) {
      row['Frame Shifts'] = getObjectText(frameShifts);
      row['Num Frame Shifts'] = `${frameShifts.length}`;
    }
    for (const {gene: {name: geneName}, mutationsByTypes} of geneDRs) {
      for (const {
        drugClass,
        mutationType,
        mutations
      } of mutationsByTypes) {
        let mutTypeHdr;
        if (drugClass) {
          if (drugClass.name === mutationType) {
            mutTypeHdr = mutationType;
          }
          else {
            mutTypeHdr = `${drugClass.name} ${mutationType}`;
          }
        }
        else {
          mutTypeHdr = `${geneName} ${mutationType}`;
        }
        row[mutTypeHdr] = getObjectTextNoGene(mutations);
      }
    }
    for (const {
      gene: {name: geneText},
      firstAA,
      lastAA,
      sdrms,
      tsms
    } of geneSeqs1 || geneSeqs2) {
      row[`${geneText} Start`] = firstAA;
      row[`${geneText} End`] = lastAA;
      const {drugClasses} = allGenes.find(({name}) => geneText === name)!;
      for (const {name: dcText} of drugClasses) {
        row[`${dcText} SDRMs`] = getObjectTextNoGene(
          sdrms.filter(({SDRMDrugClass: dc}) => dcText === dc?.name)
        );
        row[`${dcText} TSMs`] = getObjectTextNoGene(
          tsms.filter(({TSMDrugClass: dc}) => dcText === dc?.name)
        );
      }
    }
    rows.push(joinCols(row));
  }
  return [{
    tableName: 'sequenceSummaries',
    header,
    rows
  }];
}
