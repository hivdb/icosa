export interface Level {
  order: number;
  SIR: 'S' | 'I' | 'R';
  text: string;
}

export interface Condition {
  /** A score, or whether the condition of a level is met */
  result: number | boolean;
}

export interface DrugResult {
  drugName: string;
  drugFullName: string;
  highestLevel?: Level | null;
  conditions: Condition[];
}

export interface DrugClassResult {
  drugClassName: string;
  drugs: DrugResult[];
}

export interface GeneResult {
  geneName: string;
  drugClasses: DrugClassResult[];
}

export interface AlgorithmName {
  ALGNAME: string;
  ALGVERSION: string;
  ALGDATE: string;
}

export interface AlgorithmInfo {
  ALGNAME_ALGVERSION: AlgorithmName;
}

/** An algorithm in the ASI XML format, ready to evaluate mutations */
export default class ASIJs {
  constructor(asiXml: string);
  getAlgorithmInfo(): AlgorithmInfo;
  /** @param mutations - Mutations with their gene, such as "RT:184V" */
  evaluate(mutations: string[]): GeneResult[];
}
