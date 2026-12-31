import set from 'lodash/set';
import isEqual from 'lodash/isEqual';
import {useState, useCallback, useMemo} from 'react';
import createPersistedState from '@hivdb/hooks/use-persisted-state';

import {
  defaultFastpConfig,
  defaultCutadaptConfig,
  defaultIvarConfig,
  type ChangeOption,
  type NGSOptions,
  type OptionName,
  type OptionValue
} from './options-form/types';

const PERSISTED_OPTIONS_KEY = (
  '--ngs2codfreq-persisted-settings-' +
  window.location.pathname
    .replace(/(?:\/ngs2codfreq|\/by-reads).*$/, '')
    .replaceAll('/', '-')
);

const usePersistedOptions = createPersistedState<NGSOptions>(
  PERSISTED_OPTIONS_KEY
);


/**
 * React hook that manages options for the NGS to CodFreq workflow.
 *
 * It persists the configuration in local storage (when enabled) and
 * provides a change handler to update nested keys.
 *
 * @returns A tuple containing the current options, a change handler and a
 * boolean indicating whether the options are still at their default values.
 */
export default function useOptions(): [NGSOptions, ChangeOption, boolean] {
  const [persistedOptions, setPersistedOptions] = usePersistedOptions({});
  const [options, setOptions] = useState<NGSOptions>({
    fastpConfig: {...defaultFastpConfig},
    cutadaptConfig: {...defaultCutadaptConfig},
    ivarConfig: {...defaultIvarConfig},
    saveInBrowser: true,
    primerType: 'off',
    ...persistedOptions
  });

  const onChange = useCallback(
    <Name extends OptionName>(key: Name, value: OptionValue<Name>) => {
      const newOptions: NGSOptions = {...options};
      if (key === '.') {
        Object.assign(newOptions, value);
      }
      else {
        set(newOptions, key, value);
      }
      if (newOptions.saveInBrowser) {
        setPersistedOptions(newOptions);
      }
      else {
        setPersistedOptions({
          saveInBrowser: false
        });
      }
      setOptions(newOptions);
    },
    [options, setPersistedOptions]
  );

  const isDefault = useMemo(
    () => {
      const {
        fastpConfig,
        cutadaptConfig,
        ivarConfig,
        primerType
      } = options;
      return (
        isEqual(fastpConfig, defaultFastpConfig) &&
        isEqual(cutadaptConfig, defaultCutadaptConfig) &&
        isEqual(ivarConfig, defaultIvarConfig) &&
        primerType === 'off'
      );
    },
    [options]
  );

  return [options, onChange, isDefault];
}
