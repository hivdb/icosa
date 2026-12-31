import React from 'react';
import {BiChevronLeft as ArrowLeft} from '@react-icons/all-files/bi/BiChevronLeft';
import {BiChevronRight as ArrowRight} from '@react-icons/all-files/bi/BiChevronRight';

import style from './style.module.scss';

export default style as {readonly [key: string]: string};

/** Props of {@link ToggleTabs} */
interface ToggleTabsProps {
  expansion: boolean;
  onToggle: () => void;
}

/** Button that shows or hides the list of tabs */
function ToggleTabs({expansion, onToggle}: ToggleTabsProps) {
  return <div className={style['toggle-tabs']}>
    <button
      onClick={onToggle}
      role="switch"
      aria-checked={expansion}>
      {expansion ? <ArrowLeft /> : <ArrowRight />}
    </button>
  </div>;
}

/**
 * Hook for vertical tabs that can be hidden. They are hidden at first if the
 * window is narrow, and again when it is resized to be so.
 *
 * @param hideIfNarrowerThan - Width of the window in pixels.
 * @returns Whether the tabs are shown, the button to change that, and a
 *   function to choose again by the width of the window.
 */
export function useToggleTabs(hideIfNarrowerThan = 900) {
  const defaultExpansion = window.innerWidth >= hideIfNarrowerThan;
  const [expansion, setExpansion] = React.useState(defaultExpansion);

  const resetExpansion = React.useCallback(
    () => {
      const newExp = window.innerWidth >= hideIfNarrowerThan;
      setExpansion(newExp);
    },
    [hideIfNarrowerThan]
  );

  React.useEffect(
    () => {
      window.addEventListener('resize', resetExpansion);
      return () => window.removeEventListener('resize', resetExpansion);
    },
    [resetExpansion]
  );

  const onToggle = React.useCallback(
    () => setExpansion(!expansion),
    [expansion]
  );

  return [
    expansion,
    <ToggleTabs key="toggle-tabs" {...{expansion, onToggle}} />,
    resetExpansion
  ] as [boolean, React.JSX.Element, () => void];
}
