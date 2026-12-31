/** Fields about a gene of a sequence or a mutation list */
export const geneSeqLevel = `
  gene { name length }
  mutations {
    text
    AAs
    unusualAAs
    reference
    position
    primaryType
    hasStop
    isUnsequenced
    isUnusual
    isAmbiguous
    triplet
  }
`;
