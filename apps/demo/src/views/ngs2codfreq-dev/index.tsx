import React from 'react';
import {useRouter} from 'found';

import NGS2CodFreq from '@hivdb/ngs2codfreq';
import type {CodFreq} from '@hivdb/ngs2codfreq/types';
import ConfigContext, {useConfigLoader} from '@hivdb/sierra-ui/config-context';
import sars2Config from '@hivdb/sierra-views/sars2/config';

/**
 * Demo page for converting NGS reads to codon frequencies.
 */
export default function NGS2CodFreqDev() {
  const {
    router,
    match: {
      location,
      location: {query: {task: taskKey} = {}} = {}
    }
  } = useRouter();

  const configContext = useConfigLoader(sars2Config);

  const handleTriggerRunner = React.useCallback(
    (newTaskKey: string) => {
      if (taskKey !== newTaskKey) {
        router.push({
          ...location,
          query: {task: newTaskKey}
        });
        return false;
      }
      return true;
    },
    [taskKey, router, location]
  );

  const handleLoad = React.useCallback((codfreqs: CodFreq[]) => {
    // eslint-disable-next-line no-console
    console.log(codfreqs);
  }, []);

  const handleAnalyze = React.useCallback((codfreqs: CodFreq[]) => {
    // eslint-disable-next-line no-console
    console.log(codfreqs);
  }, []);

  return (
    <ConfigContext.Provider value={configContext}>
      <ConfigContext.Consumer>
        {config => (
          <NGS2CodFreq
            key={taskKey || 'new-uploader'}
            config={config}
            taskKey={taskKey}
            onLoad={handleLoad}
            onAnalyze={handleAnalyze}
            onTriggerRunner={handleTriggerRunner}
          />
        )}
      </ConfigContext.Consumer>
    </ConfigContext.Provider>
  );
}
