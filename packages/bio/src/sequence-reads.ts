import isEqual from 'lodash/isEqual';
import {csvParse} from '@hivdb/csv';

/** Whether the cells of a row are separated by tabs */
function testTSV(text: string): boolean {
  return !!text && /\t/.test(text);
}

/** Split a row into cells and remove their quotes */
function tsvrow(row: string): string[] {
  const cells = row.split(/\t/g);
  return cells.map(c => {
    c = c.trim();
    if (/^"[\s\S]*"$/.test(c)) {
      c = c.replace(/^"|"$/g, '');
    }
    c = c.trim();
    c = c.replace(/""/g, '"');
    return c;
  });
}

/**
 * Which names of a gene in a file stand for `gene`. Positions out of `range`
 * belong to another definition; `posOffset` is added to the others.
 */
export interface GeneValidatorDef {
  regexp: string;
  gene: string;
  posOffset?: number;
  range?: [number, number];
}

/** The codons that were read at a position */
export interface GenePositionRecord {
  gene: string;
  position: number;
  totalReads: number;
  allCodonReads: {codon: string, reads: number}[];
}

/** A region outside of the genes, and the consensus of its reads */
export interface UntranslatedRegion {
  name: string;
  refStart: number;
  refEnd: number;
  consensus: string;
}

/** Reads of one sample */
export interface SequenceReads {
  name: string;
  allReads: GenePositionRecord[];
  /** Not available for AAVF files */
  untranslatedRegions?: UntranslatedRegion[];
}

/**
 * Normalize the name of a gene and a position in it. Both are null when they
 * are not valid.
 */
export type GeneValidator = (
  gene: string,
  pos: number
) => [gene: string, pos: number] | [gene: null, pos: null];

/**
 * Build a function to normalize gene names and positions.
 *
 * @param geneValidatorDefs - Definitions of gene validation rules.
 * @returns A function mapping input gene and position to normalized values.
 */
export function buildGeneValidator(
  geneValidatorDefs: GeneValidatorDef[]
): GeneValidator {
  const patternPairs: [RegExp, string, number, [number, number]?][] = [];
  for (const {
    regexp,
    gene,
    posOffset = 0,
    range
  } of geneValidatorDefs) {
    patternPairs.push([new RegExp(regexp, 'i'), gene, posOffset, range]);
  }
  return (gene, pos) => {
    for (const [pattern, normGene, posOffset, range] of patternPairs) {
      if (pattern.test(gene)) {
        if (!range || (pos >= range[0] && pos <= range[1])) {
          return [normGene, pos + posOffset];
        }
      }
    }
    return [null, null];
  };
}

/**
 * Read an AAVF file (Amino Acid Variant Format). It lists the variants only, so
 * the reads that are left are those of the reference codon.
 */
function parseAAVF(
  name: string,
  rows: string[],
  geneValidator: GeneValidator
) {
  const gpMap: Record<string, GenePositionRecord> = {};
  const gpRefMap: Record<string, string> = {};
  for (const rowText of rows) {
    const row = tsvrow(rowText);
    if (row.length === 0) {
      continue;
    }
    if (row[0].startsWith('#') || !row.some(c => !!c)) {
      continue;
    }
    let gene: string | null;
    let posText: string;
    let altFreqText: string;
    let covText: string;
    // A line can end before the last column
    let info: string;
    [, gene, posText,,,, altFreqText, covText, info = ''] = row;
    let pos: number | null = parseInt(posText, 10);
    if (isNaN(pos)) {
      continue;
    }
    [gene, pos] = geneValidator(gene, pos);
    if (gene == null || pos == null) {
      continue;
    }
    const coverage = parseInt(covText, 10);
    if (isNaN(coverage)) {
      continue;
    }
    if (coverage === 0) {
      continue;
    }

    let refCodon: string | undefined = undefined;
    let altCodons = [];
    let altCodonCounts = [];
    for (const infochunk of info.split(/;/g)) {
      let [key, val = ''] = infochunk.split(/=/g);
      key = key.trim();
      switch (key) {
        case 'RC':
          refCodon = val.trim().toUpperCase();
          break;
        case 'AC':
          for (const codon of val.split(/,/g)) {
            altCodons.push(codon.trim().toUpperCase());
          }
          break;
        case 'ACC':
          for (const count of val.split(/,/g)) {
            altCodonCounts.push(parseInt(count.trim()));
          }
          break;
        case 'ACF':
          if (altCodonCounts.length === 0) {
            for (const freq of val.split(/,/g)) {
              altCodonCounts.push(
                Math.round(parseFloat(freq.trim()) * coverage)
              );
            }
          }
          break;
        default:
          break;
      }
    }
    if (refCodon && refCodon.length === 6) {
      // deletion in next position
      pos += 1;
      refCodon = refCodon.slice(3);
      altCodons = altCodons.map(alt => alt.slice(3));
    }
    if (altCodons.length === 1 && altCodonCounts.length === 0) {
      const altFreq = parseFloat(altFreqText);
      if (isNaN(altFreq)) {
        continue;
      }
      altCodonCounts.push(Math.round(altFreq * coverage));
    }
    const gpKey = `${gene}${pos}`;
    const allCodonReads = (
      altCodons
        .map((codon, idx) => ({
          codon, reads: altCodonCounts[idx] || 0
        }))
        .filter(({codon}) => codon !== refCodon)
    );
    if (!(gpKey in gpMap)) {
      gpMap[gpKey] = {
        gene,
        position: pos,
        totalReads: coverage,
        allCodonReads: []
      };
    }
    gpMap[gpKey].allCodonReads = [
      ...gpMap[gpKey].allCodonReads,
      ...allCodonReads
    ];
    if (refCodon) {
      gpRefMap[gpKey] = refCodon;
    }
  }
  for (const gpKey in gpMap) {
    const gpData = gpMap[gpKey];
    const refCount = (
      gpData.totalReads -
      gpData.allCodonReads
        .map(({reads}) => reads)
        .reduce((a, b) => a + b, 0)
    );
    if (gpKey in gpRefMap) {
      gpData.allCodonReads.push({
        codon: gpRefMap[gpKey],
        reads: refCount
      });
    }
  }
  return {
    name,
    allReads: Object.values(gpMap)
  };
}


/** Tell by the header which columns a CodFreq file has */
function detectCodFreqDialect(firstRow: string[]): string {
  if (isEqual(firstRow, [
    'gene',
    'pos',
    'depth',
    'codon',
    'v_count',
    'v_name',
    'depth_F',
    'v_fwd'
  ])) {
    return 'virolab';
  }
  else {
    return 'general';
  }
}


/** Read a CodFreq file, with one row for each codon of a position */
function parseCodFreq(
  name: string,
  rows: string[][],
  geneValidator: GeneValidator
) {
  const gpMap: Record<string, GenePositionRecord> = {};
  // Gene, AAPos, TotalReads, Codon, CodonReads
  const [firstRow] = rows;
  const dialect = detectCodFreqDialect(firstRow);
  for (const row of rows) {
    if (row.length < 5) {
      continue;
    }
    const [geneText, posText, totalReadsText, codonText, codonReadsText] = row;
    let codon = codonText.toUpperCase();
    const origPos = parseInt(posText, 10);
    if (isNaN(origPos)) {
      continue;
    }
    let [gene, aaPos] = geneValidator(geneText, origPos);
    // skip header and problem rows
    if ( gene == null || aaPos == null) {
      continue;
    }
    const totalReads = parseInt(totalReadsText, 10);
    if (isNaN(totalReads)) {
      continue;
    }
    if (totalReads === 0) {
      continue;
    }
    const codonReads = parseInt(codonReadsText, 10);
    if (isNaN(codonReads)) {
      continue;
    }
    if (codonReads === 0) {
      continue;
    }
    /*
     * The backend now supports handling frameshift
    const delLen = (codon.match(/-/g) || []).length;
    if (delLen < 3) {
      codon = codon.replace(/-/g, '');
    }
    if (codon.length < 3) {
      continue;
    } */
    if (dialect === 'general') {
      const gpKey = `${gene}$$##$$${aaPos}`;
      if (!(gpKey in gpMap)) {
        gpMap[gpKey] = {
          gene,
          position: aaPos,
          totalReads,
          allCodonReads: []
        };
      }
      gpMap[gpKey].allCodonReads.push({codon, reads: codonReads});
    }
    else if (dialect === 'virolab') {
      const delLen = (codon.match(/-/g) || []).length;
      const aaDelLen = Math.floor(delLen / 3);
      if (aaDelLen > 0) {
        if (codon.slice(-3) === '---') {
          // if the gap is codon aligned, virolab dialect
          // shift the deletion one codon prior
          aaPos --;
        }
        codon = '---';
      }
      for (let pos = aaPos - aaDelLen + Number(aaDelLen > 0); pos <= aaPos; pos ++) {
        const gpKey = `${gene}$$##$$${pos}`;
        if (!(gpKey in gpMap)) {
          gpMap[gpKey] = {
            gene,
            position: pos,
            totalReads,
            allCodonReads: []
          };
        }
        gpMap[gpKey].allCodonReads.push({codon, reads: codonReads});
      }
    }
  }
  return {
    name,
    allReads: Object.values(gpMap)
  };
}


const utrBegin = /^# *--- *untranslated regions begin *---/;
const utrEnd = /^# *--- *untranslated regions end *---/;
/** Such as "# 5'UTR 1..20: ACGT" */
const utrPattern = (
  /# *(?<name>[\S]+) (?<refStart>\d+)\.\.(?<refEnd>\d+): *(?<consensus>[\S]+)/
);

/** Take the untranslated regions, which are comments, out of the rows */
function parseUntransRegions(
  rows: string[]
): [UntranslatedRegion[], string[]] {
  let begin = false;
  const results: UntranslatedRegion[] = [];
  const remainRows: string[] = [];
  for (const row of rows) {
    if (utrEnd.test(row)) {
      begin = false;
    }
    else if (begin) {
      const match = utrPattern.exec(row);
      if (match && match.groups) {
        const {name, refStart, refEnd, consensus} = match.groups;
        results.push({
          name,
          refStart: Number(refStart),
          refEnd: Number(refEnd),
          consensus
        });
      }
    }
    else if (utrBegin.test(row)) {
      begin = true;
    }
    else {
      remainRows.push(row);
    }
  }
  return [results, remainRows];
}

/**
 * Parse sequence read data in multiple supported formats.
 *
 * @param name - Sample name.
 * @param data - Raw text content of the sequence reads file.
 * @param geneValidator - Function to normalize gene names and positions.
 * @returns Parsed reads along with untranslated region information.
 */
export function parseSequenceReads(
  name: string,
  data: string,
  geneValidator: GeneValidator
): SequenceReads {
  const [
    untranslatedRegions,
    unparsedRows
  ] = parseUntransRegions(data.split(/[\r\n]+/g));
  let rows: string[][];
  if (unparsedRows[0].startsWith('##fileformat=AAVF')) {
    return parseAAVF(name, unparsedRows, geneValidator);
  }
  else if (testTSV(unparsedRows[0])) {
    rows = unparsedRows.map(tsvrow);
  }
  else {
    rows = csvParse(unparsedRows.join('\n'), false);
  }
  return {
    ...parseCodFreq(name, rows, geneValidator),
    untranslatedRegions
  };
}
