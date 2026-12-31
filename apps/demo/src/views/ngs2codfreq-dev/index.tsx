import React from 'react';
import {useRouter} from 'found';

import NGS2CodFreq from '@hivdb/sierra-ui/ngs2codfreq';
import ConfigContext, {useConfigLoader} from '@hivdb/sierra-ui/config-context';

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

  const configContext = useConfigLoader({
    configFromURL:
      'https://s3-us-west-2.amazonaws.com/cms.hivdb.org/chiro-dev2/' +
      'pages/sierra-sars2.json'
  });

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

  const handleLoad = React.useCallback((codfreqs: unknown[]) => {
    console.log(codfreqs);
  }, []);

  const handleAnalyze = React.useCallback((codfreqs: unknown[]) => {
    console.log(codfreqs);
  }, []);

  return (
    <ConfigContext.Provider value={configContext}>
      <NGS2CodFreq
        key={taskKey || 'new-uploader'}
        taskKey={taskKey}
        onLoad={handleLoad}
        onAnalyze={handleAnalyze}
        onTriggerRunner={handleTriggerRunner}
      />
    </ConfigContext.Provider>
  );
}
