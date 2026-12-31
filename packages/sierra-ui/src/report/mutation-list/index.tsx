import ConfigContext from '../../config-context';

import GeneMutationList from './gene-mutation-list';
import style from './style.module.scss';
import type {MutationListProps} from './types';
import type {MutationConfig} from '../../mutation/types';

/**
 * Whether the settings are loaded. Those of a website which has its own config
 * may lack some.
 */
function isValidConfig(
  config: MutationConfig | null
): config is MutationConfig {
  return (
    typeof config?.geneDisplay === 'object' &&
    typeof config.messages === 'object'
  );
}

/**
 * Renders mutation lists grouped by gene.
 *
 * @param allGeneMutations - Mutations grouped by gene for pattern analysis.
 * @param allGeneSequenceReads - Gene sequence reads for seqReads analysis.
 * @param alignedGeneSequences - Aligned gene sequences for sequence analysis.
 * @returns Unordered list of gene mutation lists.
 */
function MutationList({
  allGeneMutations,
  allGeneSequenceReads,
  alignedGeneSequences
}: MutationListProps) {
  const geneSeqs = (
    allGeneSequenceReads || // seqReads analysis
    alignedGeneSequences || // sequence analysis
    allGeneMutations // pattern analysis
  ) || [];

  const [config] = ConfigContext.use();

  if (!isValidConfig(config)) {
    return <ul className={style['mutation-list']} />;
  }

  const {geneDisplay} = config;

  return <ul className={style['mutation-list']}>
    {geneSeqs.map(geneSeq => (
      <GeneMutationList
       key={geneSeq.gene.name}
       {...geneSeq}
       config={config}
       geneDisplay={geneDisplay} />
    ))}
  </ul>;
}

export default MutationList;
