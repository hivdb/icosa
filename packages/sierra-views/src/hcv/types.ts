/** Amino acid mutation as returned by Sierra. */
export interface HCVMutation {
  text: string;
  position: number;
  reference: string;
  AAs: string;
  isUnsequenced: boolean;
  isUnusual: boolean;
  hasStop?: boolean;
  isAmbiguous?: boolean;
  triplet?: string;
}

/** Mutations of a gene */
export interface HCVGeneMutations<Mutation extends HCVMutation = HCVMutation> {
  gene: {name: string};
  mutations: Mutation[];
}

/** Mutations classified for the resistance report. */
export interface HCVMutationGroup<Mutation extends HCVMutation = HCVMutation> {
  mutationType: 'Major' | 'Other';
  mutations: (Mutation & {isDRM: boolean})[];
}
