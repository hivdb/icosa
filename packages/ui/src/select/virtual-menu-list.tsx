import React from 'react';
import {components, type MenuListProps} from 'react-select';

import type {SelectOption} from './types';

const ROW_HEIGHT = 36;
const OVERSCAN = 5;

const rowStyle: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  right: 0,
  height: ROW_HEIGHT,
  overflow: 'hidden',
  whiteSpace: 'nowrap'
};

/**
 * Menu of a select that only renders the visible options, for lists with
 * thousands of them. Every option takes a single line.
 *
 * @param props - Props that react-select passes to its `MenuList`.
 * @returns The menu.
 */
export default function VirtualMenuList<
  Option extends SelectOption = SelectOption
>(
  props: MenuListProps<Option, false>
) {
  const {children, maxHeight, innerRef} = props;
  // Its type has the JSX namespace of an older React
  const MenuList = components.MenuList as React.ElementType<
    MenuListProps<Option, false>
  >;
  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [scrollTop, setScrollTop] = React.useState(0);
  const rows = Array.isArray(children) ?
    children as React.ReactElement<{isFocused?: boolean}>[] : null;
  const focusedIndex = rows ?
    rows.findIndex(row => row.props.isFocused) : -1;

  const setRef = React.useCallback(
    (elem: HTMLDivElement | null) => {
      listRef.current = elem;
      if (typeof innerRef === 'function') {
        innerRef(elem);
      }
      else if (innerRef) {
        innerRef.current = elem;
      }
    },
    [innerRef]
  );

  // The keyboard can move to an option that is not rendered yet
  React.useLayoutEffect(
    () => {
      const list = listRef.current;
      if (!list || focusedIndex < 0) {
        return;
      }
      const top = focusedIndex * ROW_HEIGHT;
      if (top < list.scrollTop) {
        list.scrollTop = top;
      }
      else if (top + ROW_HEIGHT > list.scrollTop + maxHeight) {
        list.scrollTop = top + ROW_HEIGHT - maxHeight;
      }
      setScrollTop(list.scrollTop);
    },
    [focusedIndex, maxHeight]
  );

  if (!rows) {
    return <MenuList {...props} />;
  }

  const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const end = Math.ceil((scrollTop + maxHeight) / ROW_HEIGHT) + OVERSCAN;

  return (
    <MenuList
      {...props}
      innerRef={setRef}
      innerProps={{
        ...props.innerProps,
        onScroll: evt => setScrollTop(evt.currentTarget.scrollTop)
      }}
    >
      <div style={{position: 'relative', height: rows.length * ROW_HEIGHT}}>
        {rows.slice(start, end).map((row, idx) => (
          <div
            key={row.key}
            style={{...rowStyle, top: (start + idx) * ROW_HEIGHT}}
          >
            {row}
          </div>
        ))}
      </div>
    </MenuList>
  );
}
