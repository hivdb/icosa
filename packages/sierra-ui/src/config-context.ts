import {useCallback} from 'react';
import memoize from 'lodash/memoize';

import createAsyncContext from '@hivdb/ui/async-context';

import type {
  PackageConfig, SierraConfig, VirusConfig
} from './sierra-config';

const fetchConfig = memoize(
  async (url: string) => {
    const resp = await fetch(url);
    return await resp.json() as VirusConfig;
  }
);

/** Whether there is nothing to load from the CMS. */
function isComplete(
  config: PackageConfig | SierraConfig
): config is SierraConfig {
  return !config.configFromURL;
}

/**
 * Create a callback that loads configuration optionally from a remote URL.
 *
 * @param config - Settings of the package with the `configFromURL` of the others,
 * or all settings.
 * @returns Callback that resolves to a shallowly frozen configuration object
 * merging local and remote settings.
 */
export function useConfigLoader(config: PackageConfig | SierraConfig) {
  return useCallback(
    async (): Promise<Readonly<SierraConfig>> => {
      if (isComplete(config)) {
        return Object.freeze({...config});
      }
      return Object.freeze({
        ...config,
        ...await fetchConfig(config.configFromURL)
      });
    },
    [config]
  );
}

export default createAsyncContext({} as Readonly<SierraConfig>);
