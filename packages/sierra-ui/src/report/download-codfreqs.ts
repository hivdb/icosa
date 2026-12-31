import React from 'react';
import {tsvStringify} from '@hivdb/csv';
import {translateCodon} from '@hivdb/bio/codonutils';
import {makeZip, makeDownload} from '@hivdb/files/download';

/** A codon and how many reads have it */
interface CodonRead {
  codon: string;
  reads: number;
}

/** The codons that were read at a position */
interface ReadRecord {
  gene: string;
  position: number;
  totalReads: number;
  allCodonReads: CodonRead[];
}

/** A part of the genome outside of the genes */
interface UntranslatedRegion {
  name: string;
  refStart: number;
  refEnd: number;
  consensus: string;
}

/** What a CodFreq file has of a sample */
export interface SequenceReads {
  name: string;
  allReads: ReadRecord[];
  untranslatedRegions?: UntranslatedRegion[];
}

/** Write the codons as a table, separated by tabs. */
function dumpReads(allReads: ReadRecord[]): string {
  const rows: Array<Record<string, string | number>> = [];
  const header = [
    'gene',
    'position',
    'totalReads',
    'codon',
    'reads',
    'aminoAcid',
    'percent'
  ];
  for (const {gene, position, totalReads, allCodonReads} of allReads) {
    for (const {codon, reads} of allCodonReads) {
      let aminoAcid: string;
      const codonWithoutGap = codon.replace(/-/g, '');
      if (codonWithoutGap === '') {
        aminoAcid = 'del';
      } else if (codonWithoutGap.length > 5) {
        aminoAcid = 'ins';
      } else if (codonWithoutGap.length < 3) {
        aminoAcid = 'X';
      } else {
        aminoAcid = translateCodon(codonWithoutGap.slice(0, 3));
      }
      const percent = (reads / totalReads).toFixed(3);
      rows.push({
        gene,
        position,
        totalReads,
        codon,
        reads,
        aminoAcid,
        percent
      });
    }
  }
  return (
    `${tsvStringify(header)}\n` +
    `${rows.map(row => tsvStringify(row, {missing: '-', header})).join('\n')}`
  );
}

/** Write the untranslated regions as comment lines before the table. */
function dumpUTR(untranslatedRegions?: UntranslatedRegion[]): string {
  const rows: string[] = [];
  if (untranslatedRegions && untranslatedRegions.length > 0) {
    rows.push('# --- untranslated regions begin ---');
    for (const {name, refStart, refEnd, consensus} of untranslatedRegions) {
      rows.push(`# ${name} ${refStart}..${refEnd}: ${consensus}`);
    }
    rows.push('# --- untranslated regions end ---\n');
  }
  return rows.join('\n');
}

/**
 * Hook generating a callback for downloading codon frequency reports.
 *
 * @param allSequenceReads - All sequence read records to export.
 * @returns Handler triggering download of codfreq files or a zip archive.
 */
export default function useDownloadCodFreqs(
  allSequenceReads: SequenceReads[]
) {
  const onDownload = React.useCallback(
    async (e?: React.SyntheticEvent) => {
      e && e.preventDefault();
      const files: Array<{fileName: string; data: string}> = [];
      for (const {name, allReads, untranslatedRegions} of allSequenceReads) {
        const data = dumpUTR(untranslatedRegions) + dumpReads(allReads);
        const fileName = `${name.replace(/\.codfreq$/, '')}.codfreq.txt`;
        files.push({fileName, data});
      }
      if (files.length > 1) {
        await makeZip('codfreqs.zip', files);
      } else if (files.length === 1) {
        const [{fileName, data}] = files;
        await makeDownload(fileName, 'text/plain', data);
      }
    },
    [allSequenceReads]
  );

  return {onDownload};
}

