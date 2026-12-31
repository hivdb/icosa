import React from 'react';

import style from './style.module.scss';


/** Props of {@link ResizeBar} */
interface ResizeBarProps {
  name: string;
  /** Receives the position within the parent element, from 0 to 1 */
  onChange: (position: number) => void;
  direction: 'horizontal' | 'vertical';
}

/** Bar between two parts of the editor, to be dragged with the mouse */
export default function ResizeBar({
  name,
  onChange,
  direction
}: ResizeBarProps) {

  const barRef = React.useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);

  const handleMouseDown = React.useCallback(() => setIsDragging(true), []);
  const handleMouseUp = React.useCallback(() => setIsDragging(false), []);
  const attrClientX = direction === 'horizontal' ? 'clientX' : 'clientY';
  const attrOffsetWidth =
    direction === 'horizontal' ? 'offsetWidth' : 'offsetHeight';
  const attrOffsetLeft =
    direction === 'horizontal' ? 'offsetLeft' : 'offsetTop';

  const handleMouseMove = React.useCallback(
    (evt: MouseEvent) => {
      const parent = barRef.current?.parentElement;
      if (isDragging && parent) {
        const clientX = evt[attrClientX];
        const containerOffsetWidth = parent[attrOffsetWidth];
        const containerOffsetLeft = parent[attrOffsetLeft];
        onChange(Math.max(
          0,
          Math.min(
            1,
            (clientX - containerOffsetLeft) / containerOffsetWidth
          )
        ));
        evt.preventDefault();
      }
    },
    [attrClientX, attrOffsetLeft, attrOffsetWidth, isDragging, onChange]
  );

  React.useEffect(
    () => {
      window.addEventListener('mousemove', handleMouseMove, false);
      window.addEventListener('mouseup', handleMouseUp, false);

      return () => {
        window.removeEventListener('mousemove', handleMouseMove, false);
        window.removeEventListener('mouseup', handleMouseUp, false);
      };
    },
    [handleMouseMove, handleMouseUp]
  );

  return (
    <div
     ref={barRef}
     data-name={name}
     onMouseDown={handleMouseDown}
     data-direction={direction}
     className={style['asiface-resize-bar']} />
  );
}
