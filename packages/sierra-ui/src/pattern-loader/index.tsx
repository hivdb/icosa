import React from 'react';
import {useRouter} from 'found';

import ConfigContext from '../config-context';
import {getLocationState} from '../location-state';
import useCurrentSelected from '../use-current-selected';

import {
  sanitizeMutations
} from '@hivdb/bio/mutation';
import {v5 as uuidv5} from 'uuid';

import type {
  Pattern,
  PatternLoaderProps
} from './types';

const UUID_NAMESPACE = '14ee7f0c-7b10-425e-a4b1-b9f0a03ab5a9';

/** Get what identifies a pattern. */
function getPatternName({name}: Pattern): string {
  return name;
}

/**
 * Get the mutation patterns of the URL, or else those of the input form.
 *
 * @returns The patterns, and whether they need to wait for the configuration
 */
function usePatterns(): [patterns: Pattern[], isPending: boolean] {
  const {
    match: {location: loc}
  } = useRouter();
  const [config, isConfigPending] = ConfigContext.use();

  const statePatterns = JSON.stringify(getLocationState(loc).patterns || []);
  const {
    name: queryName,
    mutations: queryMuts
  }: {name?: string; mutations?: string} = loc.query || {};

  const patterns = React.useMemo<Pattern[]>(
    () => {
      let patterns = JSON.parse(statePatterns) as Pattern[];
      if (config && !isConfigPending && queryMuts) {
        let name = queryName;
        let mutations = queryMuts
          .split(/\s*[,+]\s*/g)
          .filter(mut => mut);
        [mutations] = sanitizeMutations(mutations, {
          defaultGene: config.mutationDefaultGene,
          geneSynonyms: config.geneSynonyms,
          geneReferences: config.geneReferences,
          messages: config.messages,
          removeErrors: true
        });
        if (!name) {
          name = mutations.join('+');
        }
        patterns = [{
          uuid: uuidv5(queryMuts, UUID_NAMESPACE),
          name,
          mutations
        }];
      }
      return patterns;
    },
    [
      statePatterns,
      config,
      isConfigPending,
      queryMuts,
      queryName
    ]
  );
  return [patterns, isConfigPending];
}

/**
 * Load mutation patterns and pass them to a render prop child.
 */
function PatternLoader({
  children,
  lazyLoad
}: PatternLoaderProps) {
  const [patterns, isPending] = usePatterns();
  const currentSelected = useCurrentSelected(
    patterns, getPatternName, lazyLoad
  );

  return children({
    patterns,
    isPending,
    currentSelected
  });
}

export default PatternLoader;
