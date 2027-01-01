import React from 'react';
import classNames from 'classnames';
import {useRouter} from 'found';

import Select from '../select';
import type {SelectOption} from '../select';
import style from './style.module.scss';

/** A page to choose */
export interface PresetOption {
  /** Last part of the address of the page */
  value: string;
  label: React.ReactNode;
}

/** Props of {@link PresetSelection} */
export interface PresetSelectionProps {
  /** The pages, which are next to each other */
  options: PresetOption[];
  placeholder: string;
  /** `large`, the default, for a page of its own, `small` next to buttons. */
  size?: 'large' | 'small';
  /** Additional CSS class names. */
  className?: string;
}

/** An option of the menu. Its text is not searched, so the value is enough. */
interface MenuOption extends SelectOption {
  value: string;
  display: React.ReactNode;
}

/**
 * Menu that opens one of several pages with the same address except for its
 * last part. It is used on these pages, and on the page above them.
 */
export default function PresetSelection({
  options,
  placeholder,
  size = 'large',
  className
}: PresetSelectionProps) {
  const {router, match: {location: {pathname}}} = useRouter();
  const menuOptions = React.useMemo(
    () => options.map(({value, label}): MenuOption => ({
      value, label: value, display: label
    })),
    [options]
  );

  const parts = pathname.replace(/\/$/, '').split('/');
  const current = menuOptions.find(({value}) => value === parts.at(-1));

  const handleChange = (option: MenuOption | null) => {
    if (option) {
      const parent = current ? parts.slice(0, -1) : parts;
      router.push(`${parent.join('/')}/${option.value}/`);
    }
  };

  return (
    <div className={classNames(style['preset-selection'], style[size], className)}>
      <Select
       name="preset"
       aria-label={placeholder}
       classNamePrefix={style[`${size}-select`]}
       placeholder={placeholder}
       options={menuOptions}
       value={current ?? null}
       formatOptionLabel={({display}) => display}
       onChange={handleChange}
       isSearchable={false} />
    </div>
  );
}
