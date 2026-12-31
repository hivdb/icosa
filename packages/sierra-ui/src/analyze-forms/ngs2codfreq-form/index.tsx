import React from 'react';
import {useRouter} from 'found';

import BigData from '@hivdb/hooks/big-data';
import ConfigContext from '../../config-context';

import NGS2CodFreq from '@hivdb/ngs2codfreq';
import Loader from '@hivdb/ui/loader';
import {buildGeneValidator} from '@hivdb/bio/sequence-reads';
import type {CodFreq, NGSRunner} from '@hivdb/ngs2codfreq/types';
import getSampleName from '../reads-file-name';
import style from '../style.module.scss';


/**
 * Normalize sequence read objects using provided gene validator.
 *
 * @param allSequenceReads - Parsed codon frequency objects.
 * @param geneValidator - Function mapping gene/position to normalized values.
 * @returns Reformatted sequence read data.
 */
function reformCodFreqs(
  allSequenceReads: CodFreq[],
  geneValidator: (g: string, p: number) => [string | null, number | null]
) {
  return allSequenceReads.map(({allReads, name, ...seqReads}) => ({
    name: getSampleName(name),
    allReads: allReads.map(({allCodonReads, gene, position, ...read}) => {
      let validatedGene: string | null = gene;
      let validatedPosition: number | null = position;
      if (gene !== null && position !== null) {
        [validatedGene, validatedPosition] = geneValidator(gene, position);
      }
      return {
        allCodonReads: allCodonReads.map(({codon, reads}) => ({codon, reads})),
        gene: validatedGene,
        position: validatedPosition,
        ...read
      };
    }),
    ...seqReads
  }));
}

/** Props of {@link NGS2CodFreqForm} */
export interface NGS2CodFreqFormProps {
  showOptionsForm?: boolean;
  runners?: NGSRunner[];
  /** Page which shows a task, without its `task` query parameter */
  redirectTo?: string;
  /** Page with the report of the converted files */
  analyzeTo?: string;
}

/**
 * Wrapper around {@link NGS2CodFreq} providing redirection into analyze
 * workflows once codon frequency files are generated.
 */
export default function NGS2CodFreqForm({
  showOptionsForm,
  runners,
  redirectTo,
  analyzeTo
}: NGS2CodFreqFormProps): React.JSX.Element {
  const {
    router,
    match: {
      location: {query: {task: taskKey} = {}} = {}
    }
  } = useRouter();
  const [config, isConfigPending] = ConfigContext.use();

  const handleTriggerRunner = React.useCallback(
    (newTaskKey: string) => {
      if (taskKey !== newTaskKey && redirectTo) {
        router.push({
          pathname: redirectTo,
          query: {task: newTaskKey}
        });
        return false;
      }
      return true;
    },
    [taskKey, router, redirectTo]
  );

  const handleAnalyze = React.useCallback(
    async (codfreqs: CodFreq[]) => {
      const geneValidator = buildGeneValidator(config!.geneValidatorDefs);
      const allSequenceReads = reformCodFreqs(
        codfreqs,
        geneValidator
      );
      await BigData.clear();
      router.push({
        pathname: analyzeTo!,
        state: {
          allSequenceReads: await BigData.save(allSequenceReads),
          outputOption: 'default'
        }
      });
    },
    [config, analyzeTo, router]
  );

  if (isConfigPending) {
    return <Loader inline />;
  } else {
    return (
      <NGS2CodFreq
       config={config}
       showOptionsForm={showOptionsForm}
       className={style['analyze-ngs2codfreq']}
       key={taskKey || 'new-ngs2codfreq'}
       taskKey={taskKey}
       runners={runners}
       onAnalyze={handleAnalyze}
       onTriggerRunner={handleTriggerRunner}
      />
    );
  }
}

export {reformCodFreqs};

