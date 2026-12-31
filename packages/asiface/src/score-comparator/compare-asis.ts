import maxBy from 'lodash/maxBy';

import type {Pattern} from '../types';
import type ASIJs from '../vendor/asi-interpreter';
import type {
  DrugClassResult,
  DrugResult,
  GeneResult,
  Level
} from '../vendor/asi-interpreter';

/** Susceptible, intermediate or resistant */
type SIR = Level['SIR'];

/** The two results of a drug, null where an algorithm has none */
export interface DrugComparison {
  drugName: string;
  oldSIR: SIR | null;
  newSIR: SIR | null;
  oldLevel: number | null;
  newLevel: number | null;
  oldScore: number | null;
  newScore: number | null;
  sirChanged: boolean;
  levelChanged: boolean;
  scoreChanged: boolean;
}

/** The two results of the drugs in a class */
export interface DrugClassComparison {
  drugClassName: string;
  drugs: DrugComparison[];
}

/** The two results of the drug classes of a gene */
export interface GeneComparison {
  geneName: string;
  drugClasses: DrugClassComparison[];
}

/** The two results of a list of mutations, and how often it was seen */
export interface PatternComparison {
  pattern: string[];
  count: number;
  genes: GeneComparison[];
}


/** The score of a drug, or null if it has levels in place of scores */
function getScore(drugResult: DrugResult | null): number | null {
  if (!drugResult) {
    return null;
  }
  const score = maxBy(drugResult.conditions || [], 'result')?.result || 0;
  return typeof score === 'number' ? score : null;
}


/** Compare the results of a drug. */
function compareDrugResult(
  oldDR: DrugResult | null,
  newDR: DrugResult | null,
  drugName: string
): DrugComparison {
  const oldSIR = oldDR?.highestLevel?.SIR || null;
  const newSIR = newDR?.highestLevel?.SIR || null;
  const oldLevel = oldDR?.highestLevel?.order || null;
  const newLevel = newDR?.highestLevel?.order || null;
  const oldScore = getScore(oldDR);
  const newScore = getScore(newDR);
  return {
    drugName,
    oldSIR,
    newSIR,
    oldLevel,
    newLevel,
    oldScore,
    newScore,
    sirChanged: oldSIR !== newSIR,
    levelChanged: oldLevel !== newLevel,
    scoreChanged: oldScore !== newScore
  };
}


/** Compare the results of all drugs that either algorithm has in a class. */
function compareDrugClassResult(
  oldDCR: DrugClassResult | null,
  newDCR: DrugClassResult | null,
  dcName: string
): DrugClassComparison {
  const drugLookup: Record<string, [DrugResult | null, DrugResult | null]> = {};
  for (const dr of (oldDCR?.drugs || [])) {
    drugLookup[dr.drugName] = [dr, null];
  }
  for (const dr of (newDCR?.drugs || [])) {
    if (dr.drugName in drugLookup) {
      drugLookup[dr.drugName][1] = dr;
    }
    else {
      drugLookup[dr.drugName] = [null, dr];
    }
  }
  return {
    drugClassName: dcName,
    drugs: Object.entries(drugLookup)
      .map(([drugName, [oldDR, newDR]]) => (
        compareDrugResult(oldDR, newDR, drugName)
      ))
  };
}


/**
 * Compare the results of all drug classes that either algorithm has for a gene.
 */
function compareGeneResult(
  oldGR: GeneResult | null,
  newGR: GeneResult | null,
  geneName: string
): GeneComparison {
  const drugClassLookup: Record<
    string,
    [DrugClassResult | null, DrugClassResult | null]
  > = {};
  for (const dcr of (oldGR?.drugClasses || [])) {
    drugClassLookup[dcr.drugClassName] = [dcr, null];
  }
  for (const dcr of (newGR?.drugClasses || [])) {
    if (dcr.drugClassName in drugClassLookup) {
      drugClassLookup[dcr.drugClassName][1] = dcr;
    }
    else {
      drugClassLookup[dcr.drugClassName] = [null, dcr];
    }
  }
  return {
    geneName,
    drugClasses: Object.entries(drugClassLookup)
      .map(([dcName, [oldDCR, newDCR]]) => (
        compareDrugClassResult(oldDCR, newDCR, dcName)
      ))
  };
}


/** Compare the results of a list of mutations. */
function compareGeneResults(
  oldGeneResults: GeneResult[],
  geneResults: GeneResult[],
  pattern: string[],
  count: number
): PatternComparison {
  const geneLookup: Record<string, [GeneResult | null, GeneResult | null]> = {};
  for (const gr of oldGeneResults) {
    geneLookup[gr.geneName] = [gr, null];
  }
  for (const gr of geneResults) {
    if (gr.geneName in geneLookup) {
      geneLookup[gr.geneName][1] = gr;
    }
    else {
      geneLookup[gr.geneName] = [null, gr];
    }
  }
  return {
    pattern,
    count,
    genes: Object.entries(geneLookup)
      .map(([geneName, [oldGR, newGR]]) => (
        compareGeneResult(oldGR, newGR, geneName)
      ))
  };
}


/** Compare the results of two algorithms for each pattern */
export default function compareASIs(
  oldAsi: ASIJs,
  asi: ASIJs,
  patterns: Pattern[]
): PatternComparison[] {
  const results = [];
  for (const {gene, pattern, count} of patterns) {
    const muts = pattern.map(mut => `${gene}:${mut}`);
    const oldGeneResults = oldAsi.evaluate(muts);
    const geneResults = asi.evaluate(muts);
    results.push(
      compareGeneResults(oldGeneResults, geneResults, pattern, count)
    );
  }
  return results;
}
