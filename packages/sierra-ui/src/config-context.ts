import {useCallback} from 'react';
import memoize from 'lodash/memoize';

import createAsyncContext from '@hivdb/ui/async-context';

import type {SierraConfig} from './sierra-config';

const fetchConfig = memoize(
  async (url: string) => {
    const resp = await fetch(url);
    return await resp.json() as Partial<SierraConfig>;
  }
);

/**
 * Create a callback that loads configuration optionally from a remote URL.
 *
 * @param config - Configuration object which may include `configFromURL`.
 * @returns Callback that resolves to a shallowly frozen configuration object
 * merging local and remote settings.
 */
export function useConfigLoader(config: Partial<SierraConfig>) {
  return useCallback(
    async (): Promise<Readonly<SierraConfig>> => {
      let loadedConfig: Partial<SierraConfig>;
      if (config.configFromURL) {
        const asyncConfig = await fetchConfig(config.configFromURL);
        loadedConfig = {
          ...config,
          ...asyncConfig
        };
      } else {
        loadedConfig = {...config};
      }

      // The package and the CMS together have all settings
      return Object.freeze(loadedConfig) as Readonly<SierraConfig>;
    },
    [config]
  );
}

export default createAsyncContext({} as Readonly<SierraConfig>);
