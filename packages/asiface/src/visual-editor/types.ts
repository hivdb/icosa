/** A comment of an algorithm, one row of the comments CSV file */
export interface AlgorithmComment {
  id: string;
  gene?: string;
  drugClass?: string;
  text?: string;
  sortTag?: string;
  /** What the condition is about: mutations, or the levels of drugs */
  conditionType?: string;
  condition?: string;
  /** Such as "2022-01-31" */
  date?: string;
}

/**
 * A rule of the drugs in one drug class, one row of the rules CSV file. Next to
 * the condition, it has "<drug> Score" or "<drug> Level" for each drug.
 */
export interface AlgorithmRule {
  rule: string;
  [drugColumn: string]: string | number | undefined;
}

/** The rules for the drugs of a class */
export interface DrugClassRules {
  drugClass: string;
  rules: AlgorithmRule[];
}
