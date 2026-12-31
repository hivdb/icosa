import React from 'react';
import style from './style.module.scss';

/** Props of {@link SIRPcntBarItem} */
interface SIRPcntBarItemProps {
  level: string;
  pcnt: number;
  children?: React.ReactNode;
}

/** The share of a level */
function SIRPcntBarItem({level, pcnt, children = null}: SIRPcntBarItemProps) {
  if (children === null) {
    children = pcnt >= 0.005 ? `${(pcnt * 100).toFixed(0)}%` : '0';
  }
  return (
    <li
     data-level={level}
     data-pcnt={pcnt}
     title={children as string}
     style={{'--level-pcnt': pcnt} as React.CSSProperties}>
      <span className={style['sir-pcnt']}>
        {children}
      </span>
    </li>
  );
}

/** A level of susceptibility and its share, from 0 to 1 */
interface LevelPcnt {
  level: string;
  pcnt: number;
}

/** Props of {@link SIRPcntBar} */
export interface SIRPcntBarProps {
  levelPcnts: LevelPcnt[];
}

/**
 * Display percentage bars for S/I/R levels.
 */
export default function SIRPcntBar({levelPcnts}: SIRPcntBarProps) {
  const isEmpty = levelPcnts.every(({pcnt}) => pcnt === 0);
  return (
    <ul className={style['sir-pcnt-bar']}>
      {levelPcnts.map(({level, pcnt}) => (
        <SIRPcntBarItem key={level} level={level} pcnt={pcnt} />
      ))}
      {isEmpty ? (
        <SIRPcntBarItem key="na" level="na" pcnt={1}>
          N/A
        </SIRPcntBarItem>
      ) : null}
    </ul>
  );
}
