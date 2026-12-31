/**
 * Type definitions for mutation-list component.
 */

import type {MergeableMutation} from '@hivdb/bio/shorten-mutation-list';

import type {MutationConfig, MutationData} from '../../mutation/types';

/**
 * Properties for {@link MutationList} component.
 */
export interface MutationListProps {
  /**
   * Mutations grouped by gene for pattern analysis.
   */
  allGeneMutations?: GeneSequence[];
  /**
   * Gene sequence reads for seqReads analysis.
   */
  allGeneSequenceReads?: GeneSequence[];
  /**
   * Aligned gene sequences for sequence analysis.
   */
  alignedGeneSequences?: GeneSequence[];
}

/**
 * Properties for {@link GeneMutationList} component.
 */
export interface GeneMutationListProps {
  /**
   * Global configuration object.
   */
  config: MutationConfig;
  /**
   * Mapping from gene name to display name.
   */
  geneDisplay: Record<string, string>;
  /**
   * Gene information containing a name field.
   */
  gene: Gene;
  /**
   * List of mutation objects for the gene.
   */
  mutations?: Mutation[];
}

/**
 * Represents a gene with its name.
 */
export interface Gene {
  name: string;
}

/**
 * Represents a gene sequence with mutations.
 */
export interface GeneSequence {
  gene: Gene;
  mutations?: Mutation[];
}

/** A mutation, as queried */
export interface Mutation extends MergeableMutation, MutationData {
  text: string;
  isUnsequenced: boolean;
}
