import React from 'react';
import Select from '@hivdb/ui/select';
import type {SelectOption} from '@hivdb/ui/select';

import type {FragmentOption} from '../../types';

import style from './style.module.scss';

/** Props for {@link FragmentDropdown}. */
interface FragmentDropdownProps {
  /** Available fragment options. */
  fragmentOptions: FragmentOption[];
  /** Currently selected fragment range. */
  seqFragment: number[];
  /** Callback when a new fragment is chosen. */
  onChange: (fragmentName: string) => void;
}

/**
 * Dropdown control for selecting a sequence fragment region.
 */
export default function FragmentDropdown({
  fragmentOptions,
  seqFragment,
  onChange
}: FragmentDropdownProps) {
  const options = React.useMemo(
    () => fragmentOptions.map(({name, seqFragment}) => ({
      value: name,
      label: `${name} (${seqFragment.join('-')})`
    })),
    [fragmentOptions]
  );

  const curValue = React.useMemo(() => {
    const [posStart, posEnd] = seqFragment;
    const match = fragmentOptions.find(({seqFragment: [s, e]}) => (
      s === posStart && e === posEnd
    ));
    const name = match ? match.name : fragmentOptions[0]?.name;
    return options.find(({value}) => value === name) ?? null;
  }, [options, fragmentOptions, seqFragment]);

  const handleChange = React.useCallback(
    (option: SelectOption | null) => option?.value && onChange(option.value),
    [onChange]
  );

  return (
    <div className={style['input-group']}>
      <h3>Select a region:</h3>
      <Select
       name="fragment"
       aria-label="Select a region"
       classNamePrefix={style.select}
       value={curValue}
       options={options}
       onChange={handleChange}
       isSearchable={false} />
    </div>
  );
}
