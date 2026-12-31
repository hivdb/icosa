import React from 'react';
import style from './style.module.scss';

/** Props of {@link Button} */
export interface ButtonProps {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  children?: React.ReactNode;
}

/** An additional button in the {@link ReportPaginator} */
export default function Button({
  onClick,
  children
}: ButtonProps) {
  return (
    <button
     className={style['navbar-button']}
     onClick={onClick}>
      {children}
    </button>
  );
}
