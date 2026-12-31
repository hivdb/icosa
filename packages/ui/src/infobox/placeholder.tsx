import React from 'react';
import {FaPlus} from '@react-icons/all-files/fa/FaPlus';

import Link from '../link';
import Infobox, {type InfoboxItem} from './index';

import style from './style.module.scss';

const EXAMPLE: InfoboxItem[] = [
  {title: 'MRN', value: '12345678'},
  {title: 'Physician', value: 'McCoy, Leonard'},
  {title: 'clinic', value: 'Starfleet Medical'},
  {title: 'Collected on', value: '2347-06-18'},
  {value: 'To boldly go where no man has gone before.'}
];

/** Props of {@link InfoboxPlaceholder} */
export interface InfoboxPlaceholderProps {
  /** Page where the user adds a record. */
  linkTo: string;
  /** Lines that are blurred in the background. */
  items?: InfoboxItem[];
  /** Text of the link, such as "Add new sample". */
  children: React.ReactNode;
}

/**
 * Box next to other {@link Infobox} that adds a record.
 *
 * @param props - {@link InfoboxPlaceholderProps}
 * @returns The box, which can be clicked.
 */
export default function InfoboxPlaceholder({
  linkTo,
  items = EXAMPLE,
  children
}: InfoboxPlaceholderProps) {
  return (
    <Infobox
      linkTo={linkTo}
      singleClick
      className={style.placeholder}
      items={items}
    >
      <Link to={linkTo} noDefaultStyle className={style['placeholder-link']}>
        <span className={style['placeholder-icon']}><FaPlus /></span>
        <span className={style['placeholder-text']}>{children}</span>
      </Link>
    </Infobox>
  );
}
