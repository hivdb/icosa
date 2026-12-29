/** Amino acid mutation as returned by Sierra. */
export interface HCVMutation {
  text: string;
  position: number;
  reference: string;
  AAs: string;
  isUnsequenced: boolean;
  isDRM?: boolean;
  isUnusual?: boolean;
  hasStop?: boolean;
  isAmbiguous?: boolean;
  triplet?: string;
}

/** Mutations of a gene, with any other field the query asked for. */
export interface HCVGeneMutations {
  gene: {name: string; length?: number};
  mutations: HCVMutation[];
  [key: string]: any;
}

/** Mutations classified for the resistance report. */
export interface HCVMutationGroup {
  mutationType: 'Major' | 'Other';
  mutations: Array<HCVMutation & {isDRM: boolean}>;
}
