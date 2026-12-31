import keyBy from 'lodash/keyBy';

import shortenMutationList from '@hivdb/bio/shorten-mutation-list';

import type {
  Coverages, Position, Region
} from '@hivdb/markdown/genome-map/types';

import type {Coverage, GeneDef, GeneSeq, ReadingFrame} from './types';

/** A position of the map, with the gene it is in */
export interface GenePosition extends Position {
  gene: string;
}

/**
 * Convert an amino acid position to absolute nucleotide position.
 *
 * @param aaPos - Amino acid position (1-based)
 * @param naPosStart - Starting nucleotide position for the gene
 * @param readingFrame - Optional reading frame adjustments
 * @returns Absolute nucleotide position
 */
function convertAAPosToAbsNAPos(
  aaPos: number,
  naPosStart: number,
  readingFrame?: ReadingFrame
): number {
  let absNAPos = naPosStart - 3 + aaPos * 3;
  if (readingFrame && readingFrame.length > 0) {
    for (const [breakpoint, offset] of readingFrame) {
      if (absNAPos > breakpoint) {
        absNAPos += offset;
      }
    }
  }
  return absNAPos;
}

/**
 * Finds where a gene is in the genome of a strain.
 *
 * @param geneDef - The gene, with one range for all strains or one for each
 * @param strain - Name of the strain
 * @returns First and last nucleotide position
 */
function getGeneRange(
  {range, rangeByStrain}: GeneDef,
  strain: string
): [number, number] {
  return range ? range : rangeByStrain![strain];
}

/**
 * Calculate vertical offset for an unsequenced region to avoid overlap.
 *
 * @param knownRegions - Existing regions on the map
 * @param posStart - Start nucleotide position
 * @param posEnd - End nucleotide position
 * @returns Offset value for the region
 */
function calcUnseqRegionOffsetY(
  knownRegions: Region[],
  posStart: number,
  posEnd: number
): number {
  const regionSize = posEnd - posStart;
  const maxAllowedOverlap = regionSize / 10;
  const defaultOffsetY = 0;
  let offsetY = defaultOffsetY;
  for (const {
    shapeType,
    posStart: krPosStart,
    posEnd: krPosEnd,
    offsetY: krOffsetY = defaultOffsetY
  } of knownRegions) {
    if (shapeType !== 'rect') {
      // only need to avoid rect shapes
      continue;
    }
    if (
      posEnd < krPosStart + maxAllowedOverlap ||
      posStart > krPosEnd - maxAllowedOverlap
    ) {
      // not overlapped
      continue;
    }
    offsetY = Math.max(offsetY, krOffsetY);
  }
  // minus 10 to have some overlap with rect regions
  return offsetY - 10;
}

/** Arguments of {@link getUnsequencedRegions} */
interface GetUnseqParams {
  strain: string;
  allGeneSeqs: GeneSeq[];
  geneDefs: GeneDef[];
  knownRegions: Region[];
  minPos: number;
  maxPos: number;
}

/**
 * Generate unsequenced regions to be rendered on the genome map.
 *
 * @param args - {@link GetUnseqParams} configuration
 * @returns List of unsequenced regions
 */
export function getUnsequencedRegions({
  strain,
  allGeneSeqs,
  geneDefs,
  knownRegions,
  minPos,
  maxPos
}: GetUnseqParams): Region[] {
  const regions: Region[] = [];
  const commonProps: Pick<
    Region, 'label' | 'fill' | 'shapeType' | 'wavyRepeats'
  > = {
    label: null,
    fill: '#ff1100',
    shapeType: 'wavy',
    wavyRepeats: 5
  };
  for (const geneDef of geneDefs) {
    const { gene, readingFrame } = geneDef;
    const range = getGeneRange(geneDef, strain);
    const geneSeq = allGeneSeqs.find(({ gene: { name } }) => name === gene);
    if (typeof geneSeq === 'undefined') {
      let [posStart, posEnd] = range;
      posStart = Math.max(posStart, minPos);
      posEnd = Math.min(posEnd, maxPos);
      if (posStart > posEnd) {
        continue;
      }
      regions.push({
        ...commonProps,
        name: `unseq-gene-${gene}`,
        posStart,
        posEnd,
        offsetY: calcUnseqRegionOffsetY(knownRegions, posStart, posEnd)
      });
    } else {
      const { unsequencedRegions = { regions: [] } } = geneSeq;
      for (let { posStart, posEnd } of unsequencedRegions.regions) {
        posStart = convertAAPosToAbsNAPos(posStart, range[0], readingFrame);
        posEnd = convertAAPosToAbsNAPos(posEnd, range[0], readingFrame) + 2;
        posStart = Math.max(posStart, minPos);
        posEnd = Math.min(posEnd, maxPos);
        if (posStart > posEnd) {
          continue;
        }
        regions.push({
          ...commonProps,
          name: `unseq-region-${gene}-${posStart}-${posEnd}`,
          posStart,
          posEnd,
          offsetY: calcUnseqRegionOffsetY(knownRegions, posStart, posEnd)
        });
      }
    }
  }
  return regions;
}

/** Arguments of {@link getGenomeMapPositions} */
interface GenomeMapPositionsParams {
  strain: string;
  allGeneSeqs: GeneSeq[];
  geneDefs: GeneDef[];
  highlightGenes: string[];
  minPos: number;
  maxPos: number;
  highlightUnusualMutation: boolean;
  highlightDRM: boolean;
}

/**
 * Calculate positions of mutations and frameshifts for genome map rendering.
 *
 * @param args - {@link GenomeMapPositionsParams} configuration
 * @returns Array of position descriptors
 */
export function getGenomeMapPositions({
  strain,
  allGeneSeqs,
  geneDefs,
  highlightGenes,
  minPos,
  maxPos,
  highlightUnusualMutation: hlUM,
  highlightDRM: hlDRM
}: GenomeMapPositionsParams): GenePosition[] {
  const geneDefMap = keyBy(geneDefs, 'gene');
  const resultPositions: GenePosition[] = [];
  for (const geneSeq of allGeneSeqs) {
    const { gene: { name: geneName }, mutations, frameShifts } = geneSeq;
    if (!(geneName in geneDefMap)) {
      continue;
    }
    const geneDef = geneDefMap[geneName];
    const { displayGene, readingFrame } = geneDef;
    const range = getGeneRange(geneDef, strain);
    const highlight = highlightGenes.includes(geneName);
    const shortMutations = shortenMutationList(mutations);

    for (const {
      position,
      text,
      isDRM,
      isUnusual,
      isUnsequenced
    } of shortMutations) {
      if (isUnsequenced) {
        continue;
      }
      const absNAPos = convertAAPosToAbsNAPos(position, range[0], readingFrame);
      if (absNAPos < minPos || absNAPos > maxPos) {
        continue;
      }
      resultPositions.push({
        gene: displayGene,
        name: highlight ? text : `${displayGene}:${text}`,
        pos: absNAPos,
        ...(highlight
          ? {
              strokeWidth: hlDRM && isDRM ? 3 : hlUM && isUnusual ? 1.5 : 1,
              fontWeight: hlDRM && isDRM ? 600 : 400,
              stroke: hlUM && isUnusual ? '#e13333' : hlDRM && isDRM ? '#1b8ecc' : '#000000',
              color: hlUM && isUnusual ? '#e13333' : hlDRM && isDRM ? '#1b8ecc' : '#000000'
            }
          : {
              stroke: '#e0e0e0',
              color: '#a0a0a0'
            })
      });
    }

    for (const { position, text } of frameShifts || []) {
      const absNAPos = convertAAPosToAbsNAPos(position, range[0], readingFrame);
      if (absNAPos < minPos || absNAPos > maxPos) {
        continue;
      }
      resultPositions.push({
        gene: displayGene,
        name: highlight ? text : `${displayGene}:${text}`,
        pos: absNAPos,
        strokeWidth: 2,
        fontWeight: 400,
        stroke: '#e13333',
        color: '#e13333'
      });
    }
  }
  return resultPositions;
}

/** Arguments of {@link getCoverages} */
interface GetCoveragesParams {
  strain: string;
  coverages?: Coverage[];
  geneDefs: GeneDef[];
  minPos: number;
  maxPos: number;
  coverageUpperLimit?: number;
}

/**
 * Format coverage data for genome map consumption.
 *
 * @param args - {@link GetCoveragesParams} configuration
 * @returns Coverage payload or undefined if no coverage provided
 */
export function getCoverages({
  strain,
  coverages,
  geneDefs,
  minPos,
  maxPos,
  coverageUpperLimit
}: GetCoveragesParams): Coverages | undefined {
  if (!coverages) {
    return;
  }
  const posStart = Math.max(
    minPos,
    Math.min(...geneDefs.map(geneDef => getGeneRange(geneDef, strain)[0]))
  );
  const posEnd = Math.min(
    maxPos,
    Math.max(...geneDefs.map(geneDef => getGeneRange(geneDef, strain)[1]))
  );
  const geneDefMap = keyBy(geneDefs, 'gene');
  const results: Array<{ position: number; coverage: number }> = [];
  for (const { gene, position, coverage } of coverages) {
    if (!(gene in geneDefMap)) {
      continue;
    }
    const geneDef = geneDefMap[gene];
    const { readingFrame } = geneDef;
    const range = getGeneRange(geneDef, strain);
    const absNAPos = convertAAPosToAbsNAPos(position, range[0], readingFrame);
    results.push({ position: absNAPos, coverage });
  }
  return {
    height: 50,
    posStart,
    posEnd,
    coverageUpperLimit,
    coverages: results.sort((a, b) => a.position - b.position)
  };
}
